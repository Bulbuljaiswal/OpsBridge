import {test} from 'node:test';
import assert from 'node:assert/strict';
import {correlateEvents, findCorrelations} from '../services/correlation.js';
import {summarize, buildTimeline} from '../services/analytics.js';

const deployment = {
  _id: 'd',
  service: 'Payment API',
  environment: 'Production',
  version: 'v2.4.1',
  status: 'Succeeded',
  timestamp: '2026-12-19T10:05:00.000Z'
};

const alert = {
  _id: 'a',
  service: 'Payment API',
  environment: 'Production',
  alertType: 'High CPU',
  status: 'Open',
  timestamp: '2026-12-19T10:12:00.000Z'
};

test('matches same service/environment seven minutes after deployment', () =>
  assert.equal(correlateEvents(deployment, alert).minutes, 7));

test('normalizes service case and whitespace', () =>
  assert.ok(correlateEvents(deployment, { ...alert, service: ' payment api ' })));

test('rejects different service', () =>
  assert.equal(correlateEvents(deployment, { ...alert, service: 'Auth' }), null));

test('rejects different environment', () =>
  assert.equal(correlateEvents(deployment, { ...alert, environment: 'Staging' }), null));

test('rejects alert before deployment', () =>
  assert.equal(
    correlateEvents(deployment, { ...alert, timestamp: '2026-12-19T10:04:59Z' }),
    null
  ));

test('includes exact zero and window boundary', () => {
  assert.equal(
    correlateEvents(deployment, { ...alert, timestamp: deployment.timestamp }).minutes,
    0
  );
  assert.equal(
    correlateEvents(deployment, { ...alert, timestamp: '2026-12-19T10:35:00Z' }).minutes,
    30
  );
});

test('rejects value just outside window and a shorter custom window', () => {
  assert.equal(
    correlateEvents(deployment, { ...alert, timestamp: '2026-12-19T10:35:00.001Z' }),
    null
  );
  assert.equal(correlateEvents(deployment, alert, 5), null);
});

test('rejects invalid dates and running deployment', () => {
  assert.equal(correlateEvents(deployment, { ...alert, timestamp: 'bad' }), null);
  assert.equal(
    correlateEvents({ ...deployment, status: 'Running' }, alert),
    null
  );
});

test('returns linked incident ID', () =>
  assert.equal(
    findCorrelations(
      [deployment],
      [alert],
      [{ _id: 'i', relatedDeploymentId: 'd', relatedAlertIds: ['a'] }]
    )[0].incidentId,
    'i'
  ));

test('timeline adds resolution event and orders newest first; MTTR is correct', () => {
  const incident = {
    _id: 'i',
    title: 'CPU',
    service: 'Payment API',
    environment: 'Production',
    status: 'Resolved',
    priority: 'P1',
    timestamp: '2026-12-19T10:13:00Z',
    resolvedAt: '2026-12-19T10:48:00Z',
    resolutionNotes: 'Rollback',
    relatedDeploymentId: 'd',
    relatedAlertIds: ['a']
  };
  const data = {
    deployments: [deployment],
    alerts: [alert],
    incidents: [incident]
  };
  assert.equal(buildTimeline(data)[0].kind, 'resolution');
  assert.equal(summarize(data, new Date('2026-12-19T11:00:00Z')).totals.mttr, 35);
  assert.equal(summarize(data).totals.openIncidents, 0);
});

test('correlation with custom window size of 15 minutes', () => {
  // 7 minutes is within 15 min window
  const match = correlateEvents(deployment, alert, 15);
  assert.ok(match !== null, 'Should match within 15 min window');
  assert.equal(match.minutes, 7);
});

test('correlation with custom window size of 5 minutes', () => {
  // 7 minutes exceeds 5 min window
  const match = correlateEvents(deployment, alert, 5);
  assert.equal(match, null, 'Should not match within 5 min window');
});

test('correlation with custom window size of 60 minutes', () => {
  // 7 minutes is within 60 min window
  const match = correlateEvents(deployment, alert, 60);
  assert.ok(match !== null, 'Should match within 60 min window');
  assert.equal(match.minutes, 7);
});

test('findCorrelations with multiple deployments matching same alert', () => {
  const deployment2 = {
    _id: 'd2',
    service: 'Payment API',
    environment: 'Production',
    version: 'v2.4.0',
    status: 'Succeeded',
    timestamp: '2026-12-19T10:08:00.000Z'
  };
  const results = findCorrelations(
    [deployment, deployment2],
    [alert],
    []
  );
  // Both deployments are within 30 min window and match the alert
  assert.equal(results.length, 2, 'Should find 2 matching deployments');
  // Sorting puts lower minutes first (alert timestamps equal); deployment2 is 4 min before alert,
  // deployment is 7 min before alert.
  assert.equal(results[0].minutes, 4, 'First match should be 4 minutes (deployment d2)');
  assert.equal(results[1].minutes, 7, 'Second match should be 7 minutes (deployment d)');
});

test('findCorrelations excludes linked incidents when calculating unlinked matches', () => {
  const deployment = { _id: 'd', service: 'Payment API', environment: 'Production', version: 'v2.4.1', status: 'Succeeded', timestamp: '2026-12-19T10:05:00.000Z' };
  const alert = { _id: 'a', service: 'Payment API', environment: 'Production', alertType: 'High CPU', status: 'Open', timestamp: '2026-12-19T10:12:00.000Z' };
  const existingIncident = { _id: 'i1', relatedDeploymentId: 'd', relatedAlertIds: ['a'] };
  const results = findCorrelations(
    [deployment],
    [alert],
    [existingIncident]
  );
  // Should still show the match but indicate it's already linked
  assert.equal(results.length, 1);
  assert.equal(results[0].incidentId, 'i1', 'Should reference the existing incident');
});

test('summarize MTTR calculation with multiple resolved incidents', () => {
  const deployment = { _id: 'd', service: 'Payment API', environment: 'Production', version: 'v2.4.1', status: 'Succeeded', timestamp: '2026-12-19T10:05:00.000Z' };
  const alert = { _id: 'a', service: 'Payment API', environment: 'Production', alertType: 'High CPU', status: 'Open', timestamp: '2026-12-19T10:12:00.000Z' };
  const incident1 = {
    _id: 'i1',
    title: 'CPU 1',
    service: 'Payment API',
    environment: 'Production',
    status: 'Resolved',
    priority: 'P1',
    timestamp: '2026-12-19T10:13:00Z',
    resolvedAt: '2026-12-19T10:48:00Z',
    resolutionNotes: 'Rollback 1',
    relatedDeploymentId: 'd',
    relatedAlertIds: ['a']
  };
  const incident2 = {
    _id: 'i2',
    title: 'CPU 2',
    service: 'Payment API',
    environment: 'Production',
    status: 'Resolved',
    priority: 'P1',
    timestamp: '2026-12-19T11:00:00Z',
    resolvedAt: '2026-12-19T11:30:00Z',
    resolutionNotes: 'Rollback 2',
    relatedDeploymentId: 'd',
    relatedAlertIds: ['a']
  };
  const data = { deployments: [deployment], alerts: [alert], incidents: [incident1, incident2] };
  const result = summarize(data);
  // MTTR = ((48-13) + (30-0)) / 2 = (35 + 30) / 2 = 32.5, rounded = 33
  assert.equal(result.totals.mttr, 33, 'MTTR should be average of both resolution durations, rounded');
  assert.equal(result.totals.resolvedIncidents, 2);
  assert.equal(result.totals.openIncidents, 0);
});

test('buildTimeline includes deployment, alert and incident events', () => {
  const deployment = { _id: 'd', service: 'Test Svc', environment: 'Production', version: 'v1', status: 'Succeeded', timestamp: '2026-12-19T10:00:00.000Z' };
  const alert = { _id: 'a', service: 'Test Svc', environment: 'Production', alertType: 'Test', status: 'Open', timestamp: '2026-12-19T10:10:00.000Z' };
  const incident = {
    _id: 'i',
    title: 'Test Incident',
    service: 'Test Svc',
    environment: 'Production',
    status: 'Resolved',
    priority: 'P1',
    timestamp: '2026-12-19T10:15:00Z',
    resolvedAt: '2026-12-19T10:45:00Z',
    resolutionNotes: 'Fixed',
    relatedDeploymentId: 'd',
    relatedAlertIds: ['a']
  };
  const data = { deployments: [deployment], alerts: [alert], incidents: [incident] };
  const timeline = buildTimeline(data);
  const kinds = timeline.map(x => x.kind);
  assert.ok(kinds.includes('deployment'), 'Should include deployment events');
  assert.ok(kinds.includes('alert'), 'Should include alert events');
  assert.ok(kinds.includes('incident'), 'Should include incident events');
  assert.ok(kinds.includes('resolution'), 'Should include resolution events');
});

test('correlation with alert status Acknowledged still matches', () => {
  const acknowledgedAlert = { ...alert, status: 'Acknowledged' };
  const match = correlateEvents(deployment, acknowledgedAlert);
  // Current rule does not filter by alert status, so it should still match
  assert.ok(match !== null, 'Should match even when alert is Acknowledged');
  assert.equal(match.minutes, 7);
});

test('correlation with deployment status Running returns null', () => {
  const runningDeployment = { ...deployment, status: 'Running' };
  const match = correlateEvents(runningDeployment, alert);
  assert.equal(match, null, 'Running deployment should be excluded from correlation');
});