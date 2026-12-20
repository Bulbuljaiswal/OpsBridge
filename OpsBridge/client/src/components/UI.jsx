import React,{useEffect,useRef} from 'react';
import {Activity, AlertTriangle, ArrowLeftRight, CheckCircle2, CircleAlert, GitBranch, X, Search, Inbox, ExternalLink, Clock, Layers} from 'lucide-react';
import {dateTime,longDate} from '../format.js';

export const eventIcons={deployment:GitBranch,alert:AlertTriangle,incident:CircleAlert,resolution:CheckCircle2};
export const kindIcons={deployments:GitBranch,alerts:AlertTriangle,incidents:CircleAlert};
export const kindLabel={deployments:'Deployment',alerts:'Alert',incidents:'Incident'};
const colors={
  Succeeded:'green',Resolved:'green','Rolled back':'purple',Failed:'red',Critical:'red',High:'orange',Warning:'yellow',Info:'blue',
  Open:'red',Investigating:'orange',Acknowledged:'blue',Running:'blue',P1:'red',P2:'orange',P3:'yellow',P4:'blue'
};
export function Pill({value}) {return <span className={'pill '+(colors[value]||'neutral')}><span className="pill-dot"/>{value}</span>}
export function EventIcon({kind}) {const Icon=eventIcons[kind]||Activity;return <span className={'event-icon '+kind}><Icon size={16}/></span>}
export function Empty({title='Nothing here yet',description='Records will appear here after you add them.',action}) {return <div className="empty"><div className="empty-icon"><Inbox size={25}/></div><strong>{title}</strong><p>{description}</p>{action}</div>}
export function SectionTitle({title,subtitle,action}) {return <div className="section-head"><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div>{action}</div>}
export function SearchBox({value,onChange,placeholder='Search records…'}) {return <label className="search"><Search size={16}/><input aria-label="Search records" value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}/></label>}
export function Modal({title,subtitle,children,onClose,wide=false}) {
  const ref=useRef(null);
  useEffect(()=>{
    const old=document.activeElement;
    const el=ref.current;el?.focus();
    const handler=e=>{
      if (e.key==='Escape') onClose();
      if (e.key==='Tab'&&el){
        const focusables=[...el.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]')];
        if (!focusables.length) return;
        const first=focusables[0],last=focusables.at(-1);
        if (e.shiftKey&&(document.activeElement===first||document.activeElement===el)){e.preventDefault();last.focus();}
        else if (!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
      }
    };
    document.addEventListener('keydown',handler);
    return ()=>{document.removeEventListener('keydown',handler);old?.focus?.();};
  },[onClose]);
  return <div className="modal-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
    <section className={'modal '+(wide?'wide':'')} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
      <header className="modal-header"><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div><button className="icon-btn" aria-label="Close dialog" onClick={onClose}><X size={20}/></button></header>
      {children}
    </section>
  </div>
}
export function EventRow({event,onClick,showDate=true}) {
  return <button className="event-row" onClick={onClick}><EventIcon kind={event.kind}/><span className="event-text"><strong>{event.label}</strong><small>{event.detail}</small></span>{showDate&&<span className="event-time">{dateTime(event.timestamp)}</span>}<span className="row-chevron">›</span></button>
}
export function MatchCard({match,onCreate,onView,busy,compact=false}) {
  return <article className={'match-card '+(compact?'compact':'')}>
    <div className="match-top"><span className="match-icon"><ArrowLeftRight size={16}/></span><div><strong>{match.alert.service}</strong><small>{match.alert.environment} · {match.minutes} min apart</small></div><Pill value={match.incidentId?'Linked incident':'Potential match'}/></div>
    <div className="connection"><div><EventIcon kind="deployment"/><span><b>{match.deployment.version}</b><small>{match.deployment.source}</small></span></div><span className="connector">→</span><div><EventIcon kind="alert"/><span><b>{match.alert.alertType}</b><small>{match.alert.source}</small></span></div></div>
    {!compact&&<p className="match-reason">{match.reason} Check deployment logs, resource metrics and application errors.</p>}
    <div className="match-footer"><span><Clock size={13}/> {longDate(match.alert.timestamp)}</span>{match.incidentId?<button className="text-btn" onClick={()=>onView(match.incidentId)}>View incident <ExternalLink size={13}/></button>:<button className="btn btn-small btn-outline" disabled={busy} onClick={()=>onCreate(match)}>Create incident</button>}</div>
  </article>
}
