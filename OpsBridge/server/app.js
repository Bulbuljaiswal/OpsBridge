import express from 'express';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { collections } from './constants.js';
import { ApiError, requireId, validate, validateWindow } from './services/validation.js';
import { correlateEvents, findCorrelations, sameScope } from './services/correlation.js';
import { buildTimeline, summarize } from './services/analytics.js';
import { seedDemo } from './services/seed.js';

export function createApp(repo, {serveFrontend = false} = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json({limit:'64kb'}));
  app.use('/api',(_req,res,next)=>{res.set('Cache-Control','no-store');next();});
  // Serialize mutations inside this single server instance to keep link validation
  // and demo loading consistent. This is not a distributed transaction.
  let tail = Promise.resolve();
  const mutation = fn => (req,res,next) => {
    const job = tail.then(()=>fn(req,res));
    tail = job.catch(()=>{});
    return job.catch(next);
  };
  async function readAll() {
    const [deployments,alerts,incidents] = await Promise.all(collections.map(x=>repo.list(x)));
    return {deployments,alerts,incidents};
  }
  async function getOr404(kind,id) {
    const record = await repo.get(kind,requireId(id));
    if (!record) throw new ApiError(404,'Record not found.');
    return record;
  }
  async function validateLinks(values) {
    const targets = [];
    if (values.relatedDeploymentId) targets.push(await getOr404('deployments',values.relatedDeploymentId));
    for (const id of values.relatedAlertIds) targets.push(await getOr404('alerts',id));
    if (targets.some(x=>!sameScope(x,values))) throw new ApiError(400,'Linked events must belong to the incident service and environment.');
  }
  async function checkReferences(kind,id,values=null) {
    if (kind === 'incidents') return;
    const references = (await repo.list('incidents')).filter(i=>kind==='deployments'?i.relatedDeploymentId===id:i.relatedAlertIds.includes(id));
    if (references.length && (!values || references.some(i=>!sameScope(i,values)))) {
      throw new ApiError(409,'This event is linked to an incident. Remove the link or delete the incident before deleting or changing its service/environment.');
    }
  }
  app.get('/api/health',(_req,res)=>res.json({status:'ok',mode:repo.mode}));
  app.get('/api/overview',async(_req,res)=>res.json(summarize(await readAll())));
  app.get('/api/timeline',async(req,res)=>{
    let events=buildTimeline(await readAll());
    if (req.query.service) events=events.filter(x=>x.service.toLowerCase()===String(req.query.service).toLowerCase());
    if (req.query.kind) events=events.filter(x=>x.kind===req.query.kind);
    if (req.query.environment) events=events.filter(x=>x.environment===req.query.environment);
    res.json(events);
  });
  app.get('/api/correlations',async(req,res)=>{
    const windowMinutes=validateWindow(req.query.window);
    const data=await readAll();
    res.json({windowMinutes,matches:findCorrelations(data.deployments,data.alerts,data.incidents,windowMinutes)});
  });
  app.post('/api/demo/seed',mutation(async(_req,res)=>res.status(201).json(await seedDemo(repo))));
  app.post('/api/incidents/from-correlation',mutation(async(req,res)=>{
    const body=req.body??{};
    const windowMinutes=validateWindow(body.windowMinutes);
    const deployment=await getOr404('deployments',body.deploymentId);
    const alert=await getOr404('alerts',body.alertId);
    const match=correlateEvents(deployment,alert,windowMinutes);
    if (!match) throw new ApiError(400,'These events do not satisfy the correlation rule.');
    const duplicate=(await repo.list('incidents')).find(i=>i.relatedDeploymentId===deployment._id&&i.relatedAlertIds.includes(alert._id));
    if (duplicate) throw new ApiError(409,'An incident already links these events.');
    const values=validate('incidents',{
      title:`${alert.alertType} — ${alert.service}`.slice(0,160),service:alert.service,environment:alert.environment,
      timestamp:alert.timestamp,priority:({Critical:'P1',High:'P2',Warning:'P3',Info:'P4'})[alert.severity],
      status:'Open',description:`Possible relationship: ${match.reason} Investigate recent changes; this is not a confirmed root cause.`,
      relatedDeploymentId:deployment._id,relatedAlertIds:[alert._id]
    });
    res.status(201).json(await repo.create('incidents',values));
  }));
  for (const kind of collections) {
    const url='/api/'+kind;
    app.get(url,async(req,res)=>{
      let records=await repo.list(kind);
      const search=String(req.query.q??'').trim().toLowerCase();
      for (const key of ['service','status','environment','severity','priority']) {
        if (req.query[key]) records=records.filter(x=>String(x[key]??'').toLowerCase()===String(req.query[key]).toLowerCase());
      }
      if (search) records=records.filter(x=>['service','title','version','alertType','description','source','assignee'].some(k=>String(x[k]??'').toLowerCase().includes(search)));
      res.json(records.sort((a,b)=>Date.parse(b.timestamp)-Date.parse(a.timestamp)));
    });
    app.get(url+'/:id',async(req,res)=>res.json(await getOr404(kind,req.params.id)));
    app.post(url,mutation(async(req,res)=>{
      const values=validate(kind,req.body);
      if (kind==='incidents') await validateLinks(values);
      res.status(201).json(await repo.create(kind,values));
    }));
    app.patch(url+'/:id',mutation(async(req,res)=>{
      const previous=await getOr404(kind,req.params.id);
      const values=validate(kind,req.body,previous);
      if (kind==='incidents') await validateLinks(values);
      else await checkReferences(kind,previous._id,values);
      res.json(await repo.update(kind,previous._id,values));
    }));
    app.delete(url+'/:id',mutation(async(req,res)=>{
      const old=await getOr404(kind,req.params.id);
      await checkReferences(kind,old._id);
      await repo.remove(kind,old._id);
      res.status(204).end();
    }));
  }
  app.use('/api',(_req,res)=>res.status(404).json({message:'API endpoint not found.'}));
  const dist=fileURLToPath(new URL('../client/dist/',import.meta.url));
  if (serveFrontend && existsSync(dist+'index.html')) {
    app.use(express.static(dist));
    app.get(/.*/,(_req,res)=>res.sendFile(dist+'index.html'));
  } else app.get('/',(_req,res)=>res.json({name:'OpsBridge API',message:'Start Vite on port 5173, or build the client.'}));
  app.use((err,_req,res,_next)=>{
    if (err.status === 400 && err.type === 'entity.parse.failed') return res.status(400).json({message:'Malformed JSON.'});
    const status=err instanceof ApiError?err.status:err.name==='ValidationError'?400:err.status===413?413:500;
    if (status===500) console.error(err);
    res.status(status).json({message:status===500?'Unexpected server error. Check API logs.':err.message});
  });
  return app;
}
