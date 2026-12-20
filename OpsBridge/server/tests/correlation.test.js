import {test} from 'node:test';
import assert from 'node:assert/strict';
import {correlateEvents,findCorrelations} from '../services/correlation.js';
import {summarize,buildTimeline} from '../services/analytics.js';
const deployment={_id:'d',service:'Payment API',environment:'Production',version:'v2.4.1',status:'Succeeded',timestamp:'2026-12-19T10:05:00.000Z'};
const alert={_id:'a',service:'Payment API',environment:'Production',alertType:'High CPU',status:'Open',timestamp:'2026-12-19T10:12:00.000Z'};
test('matches same service/environment seven minutes after deployment',()=>assert.equal(correlateEvents(deployment,alert).minutes,7));
test('normalizes service case and whitespace',()=>assert.ok(correlateEvents(deployment,{...alert,service:' payment api '})));
test('rejects different service',()=>assert.equal(correlateEvents(deployment,{...alert,service:'Auth'}),null));
test('rejects different environment',()=>assert.equal(correlateEvents(deployment,{...alert,environment:'Staging'}),null));
test('rejects alert before deployment',()=>assert.equal(correlateEvents(deployment,{...alert,timestamp:'2026-12-19T10:04:59Z'}),null));
test('includes exact zero and window boundary',()=>{
  assert.equal(correlateEvents(deployment,{...alert,timestamp:deployment.timestamp}).minutes,0);
  assert.equal(correlateEvents(deployment,{...alert,timestamp:'2026-12-19T10:35:00Z'}).minutes,30);
});
test('rejects value just outside window and a shorter custom window',()=>{
  assert.equal(correlateEvents(deployment,{...alert,timestamp:'2026-12-19T10:35:00.001Z'}),null);
  assert.equal(correlateEvents(deployment,alert,5),null);
});
test('rejects invalid dates and running deployment',()=>{
  assert.equal(correlateEvents(deployment,{...alert,timestamp:'bad'}),null);
  assert.equal(correlateEvents({...deployment,status:'Running'},alert),null);
});
test('returns linked incident ID',()=>assert.equal(findCorrelations([deployment],[alert],[{_id:'i',relatedDeploymentId:'d',relatedAlertIds:['a']}])[0].incidentId,'i'));
test('timeline adds resolution event and orders newest first; MTTR is correct',()=>{
  const incident={_id:'i',title:'CPU',service:'Payment API',environment:'Production',status:'Resolved',priority:'P1',timestamp:'2026-12-19T10:13:00Z',resolvedAt:'2026-12-19T10:48:00Z',resolutionNotes:'Rollback',relatedDeploymentId:'d',relatedAlertIds:['a']};
  const data={deployments:[deployment],alerts:[alert],incidents:[incident]};
  assert.equal(buildTimeline(data)[0].kind,'resolution');
  assert.equal(summarize(data,new Date('2026-12-19T11:00:00Z')).totals.mttr,35);
  assert.equal(summarize(data).totals.openIncidents,0);
});
