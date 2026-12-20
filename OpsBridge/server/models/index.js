import mongoose from 'mongoose';
import * as c from '../constants.js';

const { Schema } = mongoose;
const str = (max = 120, required = true) => ({ type: String, trim: true, required, maxlength: max });
const choice = (values) => ({type: String, enum: values, required: true});
const common = {
  service: str(),
  environment: choice(c.environments),
  timestamp: {type: Date, required: true},
  description: { ...str(2000, false), default: '' }
};
const options = {timestamps: true, versionKey: false};
const deployment = new Schema({
  ...common, version: str(80), source: choice(c.deploymentSources),
  status: choice(c.deploymentStatuses)
}, options);
const alert = new Schema({
  ...common, alertType: str(), source: choice(c.alertSources),
  severity: choice(c.severities), status: choice(c.alertStatuses)
}, options);
const incident = new Schema({
  ...common, title: str(160), priority: choice(c.priorities),
  status: choice(c.incidentStatuses), assignee: {...str(120, false), default: ''},
  relatedDeploymentId: {type: Schema.Types.ObjectId, ref: 'Deployment', default: null},
  relatedAlertIds: [{type: Schema.Types.ObjectId, ref: 'Alert'}],
  resolutionNotes: {...str(2000, false), default: ''},
  resolvedAt: {type: Date, default: null}
}, options);
for (const schema of [deployment, alert, incident]) {
  schema.index({service: 1, environment: 1, timestamp: -1});
  schema.index({timestamp: -1});
}
incident.index({relatedDeploymentId: 1});
incident.index({relatedAlertIds: 1});
export const models = {
  deployments: mongoose.model('Deployment', deployment),
  alerts: mongoose.model('Alert', alert),
  incidents: mongoose.model('Incident', incident)
};
