import React,{useState} from 'react';
import {Modal,kindLabel} from './UI.jsx';
import {localInput} from '../format.js';
const options={
  environment:['Production','Staging','Development'],
  deploymentStatus:['Succeeded','Failed','Running','Rolled back'],
  alertStatus:['Open','Acknowledged','Resolved'],
  incidentStatus:['Open','Investigating','Resolved'],
  severity:['Critical','High','Warning','Info'],
  priority:['P1','P2','P3','P4'],
  deploymentSource:['Jenkins','GitHub Actions','GitLab CI','Manual'],
  alertSource:['CloudWatch','Prometheus','Datadog','Manual']
};
function initial(kind,record) {
  const base={service:'',environment:'Production',timestamp:localInput(),description:''};
  const extra=kind==='deployments'?{version:'',status:'Succeeded',source:'Jenkins'}:kind==='alerts'?{alertType:'',status:'Open',source:'CloudWatch',severity:'High'}:{title:'',priority:'P2',status:'Open',assignee:'',resolutionNotes:'',relatedDeploymentId:'',relatedAlertIds:[]};
  const value={...base,...extra};
  if(record)for(const key of Object.keys(value))value[key]=record[key]??value[key];
  if(record)value.timestamp=localInput(record.timestamp);
  return value;
}
export default function RecordForm({kind,record,data,onClose,onSave,busy}) {
  const [form,setForm]=useState(()=>initial(kind,record));
  const [error,setError]=useState('');
  const set=(key,value)=>setForm(f=>({...f,[key]:value}));
  const field=(key,label,choices,required=true)=> <label className="field"><span>{label}{required&&<i> *</i>}</span>{choices?<select required={required} value={form[key]} onChange={e=>set(key,e.target.value)}>{choices.map(x=><option key={x}>{x}</option>)}</select>:<input required={required} value={form[key]} onChange={e=>set(key,e.target.value)} maxLength={key==='title'?160:key==='version'?80:120} placeholder={key==='service'?'e.g. Payment API':''}/>}</label>;
  const same=x=>x.service.toLowerCase()===form.service.trim().toLowerCase()&&x.environment===form.environment;
  async function submit(e) {
    e.preventDefault();setError('');
    try{
      const payload={...form,timestamp:new Date(form.timestamp).toISOString()};
      if(kind==='incidents')payload.relatedDeploymentId=payload.relatedDeploymentId||null;
      await onSave(payload);
    }catch(err){setError(err.message);}
  }
  return <Modal title={`${record?'Edit':'New'} ${kindLabel[kind].toLowerCase()}`} subtitle="Record a simulated or manually entered engineering event." onClose={onClose} wide>
    <form onSubmit={submit}><div className="modal-body">
      {error&&<div className="error-box" role="alert">{error}</div>}
      <div className="form-grid">
        {field('service','Service')}
        {field('environment','Environment',options.environment)}
        {kind==='deployments'&&<>{field('version','Version')}{field('source','Source',options.deploymentSource)}{field('status','Deployment status',options.deploymentStatus)}</>}
        {kind==='alerts'&&<>{field('alertType','Alert type')}{field('source','Source',options.alertSource)}{field('severity','Severity',options.severity)}{field('status','Alert status',options.alertStatus)}</>}
        {kind==='incidents'&&<>{field('title','Incident title')}{field('assignee','Assignee',null,false)}{field('priority','Priority',options.priority)}{field('status','Incident status',options.incidentStatus)}</>}
        <label className="field"><span>Event time (local) <i>*</i></span><input type="datetime-local" required value={form.timestamp} onChange={e=>set('timestamp',e.target.value)}/></label>
        <label className="field full"><span>Description</span><textarea rows="3" value={form.description} maxLength={2000} onChange={e=>set('description',e.target.value)} placeholder="What happened?"/></label>
        {kind==='incidents'&&<>
          <label className="field full"><span>Related deployment</span><select value={form.relatedDeploymentId} onChange={e=>set('relatedDeploymentId',e.target.value)}><option value="">None</option>{data.deployments.filter(x=>same(x)||x._id===form.relatedDeploymentId).map(x=><option value={x._id} key={x._id}>{x.service} · {x.version}</option>)}</select></label>
          <fieldset className="field full"><legend>Related alerts</legend>{data.alerts.filter(x=>same(x)||form.relatedAlertIds.includes(x._id)).length?data.alerts.filter(x=>same(x)||form.relatedAlertIds.includes(x._id)).map(x=><label className="check-label" key={x._id}><input type="checkbox" checked={form.relatedAlertIds.includes(x._id)} onChange={e=>set('relatedAlertIds',e.target.checked?[...form.relatedAlertIds,x._id]:form.relatedAlertIds.filter(id=>id!==x._id))}/>{x.alertType} · {x.service}</label>):<small className="muted">Related alerts from the selected service and environment appear here.</small>}</fieldset>
          <label className="field full"><span>Resolution notes {form.status==='Resolved'&&<i>*</i>}</span><textarea rows="3" required={form.status==='Resolved'} maxLength={2000} value={form.resolutionNotes} onChange={e=>set('resolutionNotes',e.target.value)} placeholder="Describe mitigation, verification and follow-up."/></label>
        </>}
      </div>
    </div><footer className="modal-footer"><button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" type="submit" disabled={busy}>{busy?'Saving…':record?'Save changes':`Create ${kindLabel[kind].toLowerCase()}`}</button></footer></form>
  </Modal>
}
