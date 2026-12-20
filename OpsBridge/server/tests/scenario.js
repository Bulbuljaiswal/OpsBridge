import assert from 'node:assert/strict';
import {createApp} from '../app.js';
export async function withApi(repo,fn){
  const server=createApp(repo).listen(0,'127.0.0.1');
  await new Promise((resolve,reject)=>{server.once('listening',resolve);server.once('error',reject);});
  const base='http://127.0.0.1:'+server.address().port+'/api';
  const request=async(path,method='GET',body)=>{
    const r=await fetch(base+path,{method,...(body===undefined?{}:{body:JSON.stringify(body),headers:{'Content-Type':'application/json'}})});
    return {status:r.status,data:r.status===204?null:await r.json()};
  };
  try{await fn(request);}finally{await new Promise(resolve=>server.close(resolve));}
}
export async function scenario(request){
  const base={service:'Payment API',environment:'Production',timestamp:'2026-12-19T10:05:00Z',description:'Test'};
  const dep=await request('/deployments','POST',{...base,version:'v2.4.1',source:'Jenkins',status:'Succeeded'});
  assert.equal(dep.status,201);
  const alert=await request('/alerts','POST',{...base,timestamp:'2026-12-19T10:12:00Z',alertType:'High CPU',source:'CloudWatch',severity:'Critical',status:'Open'});
  assert.equal(alert.status,201);
  assert.equal((await request('/deployments/'+dep.data._id)).status,200);
  assert.equal((await request('/deployments?q=payment')).data.length,1);
  assert.equal((await request('/deployments?status=Failed')).data.length,0);
  assert.equal((await request('/deployments','POST',{...base,version:'',source:'Jenkins',status:'Succeeded'})).status,400);
  assert.equal((await request('/deployments/invalid')).status,400);
  assert.equal((await request('/deployments/000000000000000000000000')).status,404);
  assert.equal((await request('/correlations?window=4')).status,400);
  assert.equal((await request('/correlations?window=5')).data.matches.length,0);
  assert.equal((await request('/correlations?window=30')).data.matches[0].minutes,7);
  const pair={deploymentId:dep.data._id,alertId:alert.data._id,windowMinutes:30};
  const inc=await request('/incidents/from-correlation','POST',pair);
  assert.equal(inc.status,201);
  assert.equal(inc.data.relatedDeploymentId,dep.data._id);
  assert.deepEqual(inc.data.relatedAlertIds,[alert.data._id]);
  assert.equal((await request('/incidents/from-correlation','POST',pair)).status,409);
  assert.equal((await request('/alerts/'+alert.data._id,'DELETE')).status,409);
  assert.equal((await request('/deployments/'+dep.data._id,'PATCH',{service:'Different'})).status,409);
  assert.equal((await request('/incidents/'+inc.data._id,'PATCH',{status:'Resolved'})).status,400);
  // Move test timestamp safely before real resolution time (works at any run date).
  const resolved=await request('/incidents/'+inc.data._id,'PATCH',{timestamp:new Date(Date.now()-10*60000).toISOString(),status:'Resolved',resolutionNotes:'Rollback verified'});
  assert.equal(resolved.status,200);
  assert.equal(resolved.data.status,'Resolved');
  assert.ok(resolved.data.resolvedAt);
  assert.equal((await request('/overview')).data.totals.mttr,10);
  assert.equal((await request('/timeline?kind=resolution')).data.length,1);
  const reopened=await request('/incidents/'+inc.data._id,'PATCH',{status:'Investigating'});
  assert.equal(reopened.data.resolvedAt,null);
  assert.equal((await request('/alerts/'+alert.data._id,'PATCH',{status:'Acknowledged'})).data.status,'Acknowledged');
  assert.equal((await request('/incidents/'+inc.data._id,'PATCH',{relatedDeploymentId:null,relatedAlertIds:[]})).status,200);
  assert.equal((await request('/alerts/'+alert.data._id,'DELETE')).status,204);
  assert.equal((await request('/deployments/'+dep.data._id,'DELETE')).status,204);
  assert.equal((await request('/incidents/'+inc.data._id,'DELETE')).status,204);
  const seed=await request('/demo/seed','POST',{});
  assert.equal(seed.status,201);
  const overview=await request('/overview');
  assert.equal(overview.data.totals.deployments,8);
  assert.equal(overview.data.totals.totalIncidents,3);
  assert.equal((await request('/demo/seed','POST',{})).status,409);
}
