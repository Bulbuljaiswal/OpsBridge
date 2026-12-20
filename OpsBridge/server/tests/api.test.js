import {test} from 'node:test';
import assert from 'node:assert/strict';
import {memoryRepository} from '../repositories/index.js';
import {scenario,withApi} from './scenario.js';
test('full API workflow: CRUD, correlation, linking, resolution, analytics, filters and seed protection',async()=>withApi(memoryRepository(),scenario));
test('rejects links across environments and invalid payload fields',async()=>withApi(memoryRepository(),async request=>{
  const d=await request('/deployments','POST',{service:'Payment API',environment:'Staging',timestamp:'2026-12-18T10:05:00Z',version:'v1',source:'Jenkins',status:'Succeeded'});
  const response=await request('/incidents','POST',{service:'Payment API',environment:'Production',timestamp:'2026-12-18T10:06:00Z',title:'Test',priority:'P1',status:'Open',relatedDeploymentId:d.data._id});
  assert.equal(response.status,400);
  assert.equal((await request('/deployments/'+d.data._id,'PATCH',{_id:'abc'})).status,400);
}));
