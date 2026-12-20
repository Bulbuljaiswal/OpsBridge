import React from 'react';
import {Pencil,Trash2,Link2} from 'lucide-react';
import {Modal,Pill,kindLabel} from './UI.jsx';
import {longDate,primaryLabel} from '../format.js';
export default function RecordDetail({kind,record:x,data,onClose,onEdit,onDelete,onView}) {
  const items=[['Service',x.service],['Environment',x.environment],['Status',<Pill value={x.status}/>],['Event time',longDate(x.timestamp)]];
  if(kind==='deployments')items.push(['Version',x.version],['Source',x.source]);
  if(kind==='alerts')items.push(['Severity',<Pill value={x.severity}/>],['Source',x.source]);
  if(kind==='incidents')items.push(['Priority',<Pill value={x.priority}/>],['Assignee',x.assignee||'Unassigned'],['Resolved at',longDate(x.resolvedAt)]);
  return <Modal title={primaryLabel(kind,x)} subtitle={kindLabel[kind]+' details'} onClose={onClose} wide>
    <div className="modal-body"><div className="detail-grid">{items.map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>
      <h3>Description</h3><p className="detail-text">{x.description||'No description provided.'}</p>
      {kind==='incidents'&&<><h3><Link2 size={16}/> Linked events</h3>
        {x.relatedDeploymentId&&<button className="linked-record" onClick={()=>onView('deployments',x.relatedDeploymentId)}>Deployment · {data.deployments.find(d=>d._id===x.relatedDeploymentId)?.version||'Unavailable'} ›</button>}
        {x.relatedAlertIds.map(id=><button className="linked-record" key={id} onClick={()=>onView('alerts',id)}>Alert · {data.alerts.find(a=>a._id===id)?.alertType||'Unavailable'} ›</button>)}
        {!x.relatedDeploymentId&&!x.relatedAlertIds.length&&<p className="muted">No linked events.</p>}
        <h3>Resolution notes</h3><p className="detail-text">{x.resolutionNotes||'Not documented yet.'}</p>
      </>}
    </div>
    <footer className="modal-footer"><button className="btn btn-danger-text" onClick={onDelete}><Trash2 size={16}/> Delete</button><span className="spacer"/><button className="btn btn-primary" onClick={onEdit}><Pencil size={15}/> Edit {kindLabel[kind].toLowerCase()}</button></footer>
  </Modal>
}
