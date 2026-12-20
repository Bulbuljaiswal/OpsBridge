import {test} from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import {mongoRepository} from '../repositories/index.js';
import {withApi,scenario} from './scenario.js';
test('MongoDB integration: real database, complete API workflow and persisted records',{timeout:30000},async()=>{
  const uri=process.env.TEST_MONGODB_URI;
  assert.ok(uri,'Set TEST_MONGODB_URI to a MongoDB server. A uniquely named test database is created and removed.');
  const dbName='opsbridge_test_'+Date.now()+'_'+Math.random().toString(16).slice(2);
  const repo=await mongoRepository(uri,{dbName});
  try{
    await withApi(repo,scenario);
    assert.equal(await mongoose.connection.db.collection('deployments').countDocuments(),8);
    assert.equal(await mongoose.connection.db.collection('incidents').countDocuments(),3);
    assert.equal(await mongoose.connection.db.collection('alerts').countDocuments(),6);
  }finally{
    await mongoose.connection.dropDatabase();
    await repo.close();
  }
});
