import mongoose from 'mongoose';
import { models } from '../models/index.js';
import { collections } from '../constants.js';
import { newId } from '../services/validation.js';

const plain = x => x == null ? x : JSON.parse(JSON.stringify(x));

export function memoryRepository() {
  const data = Object.fromEntries(collections.map(k => [k, new Map()]));
  return {
    mode: 'demo',
    async list(kind) { return [...data[kind].values()].map(plain); },
    async get(kind,id) { return plain(data[kind].get(id) ?? null); },
    async create(kind, values) {
      const now = new Date().toISOString();
      const record = {...plain(values), _id: newId(), createdAt: now, updatedAt: now};
      data[kind].set(record._id,record); return plain(record);
    },
    async update(kind,id,values) {
      if (!data[kind].has(id)) return null;
      const record = {...data[kind].get(id),...plain(values),updatedAt:new Date().toISOString()};
      data[kind].set(id,record); return plain(record);
    },
    async remove(kind,id) { return data[kind].delete(id); }
  };
}
export async function mongoRepository(uri, options = {}) {
  await mongoose.connect(uri,{serverSelectionTimeoutMS: 7000,...options});
  return {
    mode: 'mongo',
    async list(kind) { return plain(await models[kind].find().sort({timestamp:-1}).lean()); },
    async get(kind,id) { return plain(await models[kind].findById(id).lean()); },
    async create(kind,values) { return plain(await models[kind].create(values)); },
    async update(kind,id,values) {
      return plain(await models[kind].findByIdAndUpdate(id,{$set:values},{new:true,runValidators:true}).lean());
    },
    async remove(kind,id) { return Boolean(await models[kind].findByIdAndDelete(id)); },
    async close() { await mongoose.disconnect(); }
  };
}
