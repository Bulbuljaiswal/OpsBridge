import { findCorrelations } from './correlation.js';
export function buildTimeline({deployments,alerts,incidents}) {
  const events = [
    ...deployments.map(x => ({...x,kind:'deployment',eventId:`d-${x._id}`,label:`${x.service} · ${x.version}`,detail:`${x.source} deployment · ${x.status}`})),
    ...alerts.map(x => ({...x,kind:'alert',eventId:`a-${x._id}`,label:x.alertType,detail:`${x.service} · ${x.source}`})),
    ...incidents.flatMap(x => [
      {...x,kind:'incident',eventId:`i-${x._id}`,label:x.title,detail:`${x.service} · ${x.priority}`},
      ...(x.resolvedAt ? [{...x,kind:'resolution',eventId:`r-${x._id}`,label:`Resolved: ${x.title}`,timestamp:x.resolvedAt,detail:x.resolutionNotes}] : [])
    ])
  ];
  return events.sort((a,b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
}
export function summarize(data,now = new Date()) {
  const {deployments,alerts,incidents} = data;
  const active = incidents.filter(x => x.status !== 'Resolved');
  const firing = alerts.filter(x => x.status !== 'Resolved');
  const resolved = incidents.filter(x => x.status === 'Resolved' && x.resolvedAt);
  const duration = resolved.map(x => (Date.parse(x.resolvedAt)-Date.parse(x.timestamp))/60000).filter(x => Number.isFinite(x) && x >= 0);
  const mttr = duration.length ? Math.round(duration.reduce((a,b)=>a+b,0)/duration.length) : null;
  const days = Array.from({length:7},(_,i)=>{
    const d = new Date(now); d.setUTCDate(d.getUTCDate()-6+i);
    const date = d.toISOString().slice(0,10);
    const count = records => records.filter(x => new Date(x.timestamp).toISOString().slice(0,10) === date).length;
    return {date, deployments:count(deployments),alerts:count(alerts),incidents:count(incidents)};
  });
  const matches = findCorrelations(deployments,alerts,incidents);
  const serviceMap = new Map();
  for (const x of [...deployments,...alerts,...incidents]) {
    const key = JSON.stringify([x.service.toLowerCase(),x.environment]);
    if (!serviceMap.has(key)) serviceMap.set(key,{service:x.service,environment:x.environment,alerts:0,incidents:0});
  }
  for (const x of firing) serviceMap.get(JSON.stringify([x.service.toLowerCase(),x.environment])).alerts++;
  for (const x of active) serviceMap.get(JSON.stringify([x.service.toLowerCase(),x.environment])).incidents++;
  return {
    totals:{deployments:deployments.length,activeAlerts:firing.length,openIncidents:active.length,resolvedIncidents:resolved.length,totalIncidents:incidents.length,mttr,correlations:matches.length},
    days, services:[...serviceMap.values()].sort((a,b)=>b.incidents-a.incidents || b.alerts-a.alerts || a.service.localeCompare(b.service)),
    recent:buildTimeline(data).slice(0,8), matches:matches.slice(0,3),
    incidentBreakdown:['Open','Investigating','Resolved'].map(status=>({status,count:incidents.filter(i=>i.status===status).length}))
  };
}
