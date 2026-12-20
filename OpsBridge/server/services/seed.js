import { ApiError } from './validation.js';
export async function seedDemo(repo, now = new Date()) {
  const existing = await Promise.all(['deployments','alerts','incidents'].map(k=>repo.list(k)));
  if (existing.some(x=>x.length)) throw new ApiError(409,'Sample data can only be loaded into an empty workspace.');
  const ago = minutes => new Date(now.getTime()-minutes*60000).toISOString();
  const deploy = (service,version,minutes,extra={}) => repo.create('deployments',{
    service,version,timestamp:ago(minutes),environment:'Production',status:'Succeeded',source:'Jenkins',
    description:'Simulated release event.',...extra
  });
  const alert = (service,alertType,severity,minutes,extra={}) => repo.create('alerts',{
    service,alertType,severity,timestamp:ago(minutes),environment:'Production',status:'Open',source:'CloudWatch',
    description:'Simulated infrastructure alert.',...extra
  });
  const incident = (title,service,minutes,extra={}) => repo.create('incidents',{
    title,service,timestamp:ago(minutes),environment:'Production',status:'Open',priority:'P2',
    assignee:'',description:'Simulated incident for investigation.',relatedDeploymentId:null,relatedAlertIds:[],
    resolutionNotes:'',resolvedAt:null,...extra
  });
  const payment = await deploy('Payment API','v2.4.1',52);
  const cpu = await alert('Payment API','High CPU utilization','Critical',45,{description:'CPU exceeded 90% on simulated production instances.'});
  const auth = await deploy('Auth Service','v1.8.0',190,{source:'GitHub Actions'});
  const latency = await alert('Auth Service','Elevated request latency','High',176,{source:'Prometheus',status:'Acknowledged'});
  await incident('Auth latency degradation','Auth Service',170,{status:'Investigating',assignee:'Platform team',relatedDeploymentId:auth._id,relatedAlertIds:[latency._id]});
  await deploy('Frontend','v3.1.2',310,{source:'GitHub Actions'});
  await alert('Database','Connection pool near limit','Warning',90,{source:'Prometheus'});
  const orders = await deploy('Order Service','v1.2.6',1570,{source:'GitLab CI',status:'Rolled back'});
  const errors = await alert('Order Service','Elevated 5xx rate','High',1560,{status:'Resolved',source:'Prometheus'});
  await incident('Order checkout errors','Order Service',1550,{status:'Resolved',priority:'P1',assignee:'Backend team',relatedDeploymentId:orders._id,relatedAlertIds:[errors._id],resolutionNotes:'Rolled back the release and confirmed error rate normalized.',resolvedAt:ago(1515)});
  await deploy('Notification Worker','v0.9.3',2900,{environment:'Staging'});
  await alert('Notification Worker','Queue backlog','Warning',2890,{environment:'Staging',status:'Resolved'});
  await deploy('Database','v5.0.1',4330,{status:'Succeeded'});
  await deploy('Frontend','v3.1.1',5770,{source:'GitHub Actions'});
  await alert('Frontend','Synthetic check failed','Info',5730,{status:'Resolved'});
  await incident('Frontend availability check','Frontend',5725,{status:'Resolved',priority:'P3',assignee:'Web team',resolutionNotes:'Recovered after cache invalidation.',resolvedAt:ago(5711)});
  await deploy('Payment API','v2.4.0',7200);
  return {deployments:8,alerts:6,incidents:3};
}
