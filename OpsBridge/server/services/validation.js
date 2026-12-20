import * as c from '../constants.js';
import mongoose from 'mongoose';

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = message => { throw new ApiError(400, message); };
export const validId = (x) => typeof x === 'string' && /^[a-f0-9]{24}$/i.test(x);
export function requireId(x) { if (!validId(x)) fail('Invalid record ID.'); return x; }
export function requiredText(value, name, max = 120) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) fail(`${name} is required (max ${max} characters).`);
  return value.trim();
}
function optionalText(value, name, max = 2000) {
  if (value == null || value === '') return '';
  return requiredText(value, name, max);
}
function enumValue(value, name, choices) {
  if (!choices.includes(value)) fail(`${name} must be one of: ${choices.join(', ')}.`);
  return value;
}
function date(value, name) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value) || !Number.isFinite(Date.parse(value))) fail(`${name} must be a valid ISO timestamp.`);
  return new Date(value).toISOString();
}
export function validateWindow(value = 30) {
  if (value === '' || Array.isArray(value) || !Number.isInteger(Number(value)) || Number(value) < 5 || Number(value) > 120) fail('Correlation window must be an integer from 5 to 120 minutes.');
  return Number(value);
}
export function validate(kind, data, previous = null, now = new Date()) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) fail('A JSON object is required.');
  const common = ['service','environment','timestamp','description'];
  const extra = {
    deployments: ['version','status','source'],
    alerts: ['alertType','status','source','severity'],
    incidents: ['title','priority','status','assignee','relatedDeploymentId','relatedAlertIds','resolutionNotes']
  }[kind];
  for (const key of Object.keys(data)) if (![...common,...extra].includes(key)) fail(`Unexpected field: ${key}.`);
  const v = {...previous,...data};
  const base = {
    service: requiredText(v.service,'Service'),
    environment: enumValue(v.environment,'Environment',c.environments),
    timestamp: date(typeof v.timestamp === 'string' ? v.timestamp : v.timestamp?.toISOString?.(),'Timestamp'),
    description: optionalText(v.description,'Description')
  };
  if (kind === 'deployments') return {...base, version: requiredText(v.version,'Version',80), status: enumValue(v.status,'Status',c.deploymentStatuses), source: enumValue(v.source,'Source',c.deploymentSources)};
  if (kind === 'alerts') return {...base, alertType: requiredText(v.alertType,'Alert type'), status: enumValue(v.status,'Status',c.alertStatuses), source: enumValue(v.source,'Source',c.alertSources), severity: enumValue(v.severity,'Severity',c.severities)};
  const status = enumValue(v.status,'Status',c.incidentStatuses);
  const notes = optionalText(v.resolutionNotes,'Resolution notes');
  const dep = v.relatedDeploymentId == null || v.relatedDeploymentId === '' ? null : String(v.relatedDeploymentId);
  if (dep) requireId(dep);
  const ids = v.relatedAlertIds ?? [];
  if (!Array.isArray(ids) || ids.length > 100 || !ids.every(x => validId(String(x)))) fail('Related alerts must be an array of valid IDs (max 100).');
  if (status === 'Resolved' && !notes) fail('Resolution notes are required to resolve an incident.');
  const resolvedAt = status === 'Resolved' ? (previous?.status === 'Resolved' && previous.resolvedAt ? new Date(previous.resolvedAt).toISOString() : now.toISOString()) : null;
  if (resolvedAt && Date.parse(base.timestamp) > Date.parse(resolvedAt)) fail('Incident timestamp cannot be later than its resolution time.');
  return {...base, title: requiredText(v.title,'Title',160), status, priority: enumValue(v.priority,'Priority',c.priorities), assignee: optionalText(v.assignee,'Assignee',120), relatedDeploymentId: dep, relatedAlertIds: [...new Set(ids.map(String))], resolutionNotes: notes, resolvedAt};
}
export const newId = () => new mongoose.Types.ObjectId().toString();
