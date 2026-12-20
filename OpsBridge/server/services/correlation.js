// Pure rule: same normalized service + environment, alert after deployment,
// within inclusive window. Running deployments are excluded.
const normalized = text => String(text ?? '').trim().toLowerCase();
export const sameScope = (a,b) => normalized(a.service) === normalized(b.service) && a.environment === b.environment;
export function correlateEvents(deployment, alert, windowMinutes = 30) {
  const minutes = (Date.parse(alert.timestamp) - Date.parse(deployment.timestamp)) / 60000;
  if (!normalized(deployment.service) || !sameScope(deployment,alert) || deployment.status === 'Running' ||
      !Number.isFinite(minutes) || minutes < 0 || minutes > windowMinutes) return null;
  return {
    deployment, alert, minutes: Number(minutes.toFixed(2)),
    reason: `${alert.alertType} occurred ${Number(minutes.toFixed(2))} min after ${deployment.version} on the same service and environment.`
  };
}
export function findCorrelations(deployments, alerts, incidents, windowMinutes = 30) {
  const results = [];
  for (const alert of alerts) {
    for (const deployment of deployments) {
      const match = correlateEvents(deployment,alert,windowMinutes);
      if (!match) continue;
      const linked = incidents.find(i => i.relatedDeploymentId === deployment._id && i.relatedAlertIds.includes(alert._id));
      results.push({...match, incidentId: linked?._id ?? null});
    }
  }
  return results.sort((a,b) => Date.parse(b.alert.timestamp) - Date.parse(a.alert.timestamp) || a.minutes - b.minutes);
}
