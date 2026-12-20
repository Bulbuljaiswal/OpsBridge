import React,{useEffect,useState} from 'react';
import {ArrowLeftRight,CalendarDays,Filter,Info,RefreshCw} from 'lucide-react';
import {api} from '../api.js';
import {Empty,EventRow,MatchCard,SearchBox,SectionTitle} from '../components/UI.jsx';
export function Correlations({revision,onCreate,onView,busy}) {
  const [windowMinutes,setWindow]=useState(30),[matches,setMatches]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[search,setSearch]=useState(''),[filter,setFilter]=useState('all');
  useEffect(()=>{let alive=true;setLoading(true);setError('');api('/correlations?window='+windowMinutes).then(response=>{if(alive)setMatches(response.matches)}).catch(e=>{if(alive)setError(e.message)}).finally(()=>{if(alive)setLoading(false)});return()=>{alive=false};},[windowMinutes,revision]);
  const visible=matches.filter(m=>(m.alert.service+' '+m.alert.alertType+' '+m.deployment.version).toLowerCase().includes(search.trim().toLowerCase())&&(filter==='all'||(filter==='linked'?m.incidentId:!m.incidentId)));
  return <>
    <div className="rule-banner"><span className="rule-icon"><ArrowLeftRight size={25}/></span><div><h2>Event correlation rules</h2><p>Same service and environment, alert occurring from 0 to {windowMinutes} minutes after a non-running deployment.</p><p className="rule-note"><Info size={14}/> A possible link is not a verified root cause. Validate with logs and metrics.</p></div><label className="window-select">Correlation window<select aria-label="Correlation window" value={windowMinutes} onChange={e=>setWindow(Number(e.target.value))}>{[5,15,30,45,60,90,120].map(n=><option key={n} value={n}>{n} minutes</option>)}</select></label></div>
    <div className="investigate-toolbar"><SearchBox value={search} onChange={setSearch} placeholder="Search correlations…"/><select className="filter" aria-label="Correlation status" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All correlations</option><option value="unlinked">Not linked</option><option value="linked">Linked to incident</option></select><span className="muted">{loading?'Checking events…':`${visible.length} potential matches`}</span></div>
    {error?<div className="error-box" role="alert">{error}</div>:loading?<div className="panel loading-panel">Checking correlation rules…</div>:visible.length?<div className="correlation-grid">{visible.map(m=><MatchCard key={m.deployment._id+m.alert._id} match={m} onCreate={match=>onCreate(match,windowMinutes)} onView={id=>onView('incidents',id)} busy={busy}/>)}</div>:<section className="panel"><Empty title="No matching correlations" description="Adjust the time window or add matching deployment and alert events."/></section>}
  </>
}
export function Timeline({events,onEvent}) {
  const [query,setQuery]=useState(''),[kind,setKind]=useState(''),[service,setService]=useState(''),[environment,setEnvironment]=useState('');
  const services=[...new Set(events.map(e=>e.service))].sort();
  const selected=events.filter(x=>(x.label+' '+x.detail+' '+x.service).toLowerCase().includes(query.toLowerCase().trim())&&(!kind||x.kind===kind)&&(!service||x.service===service)&&(!environment||x.environment===environment));
  const groups=new Map();
  selected.forEach(x=>{const day=new Date(x.timestamp).toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'});if(!groups.has(day))groups.set(day,[]);groups.get(day).push(x);});
  const filter=(label,value,set,choices)=><select className="filter" aria-label={label} value={value} onChange={e=>set(e.target.value)}><option value="">{label}</option>{choices.map(x=><option key={x} value={x}>{x.charAt(0).toUpperCase()+x.slice(1)}</option>)}</select>;
  return <section className="panel"><div className="records-toolbar"><SearchBox value={query} onChange={setQuery} placeholder="Search timeline…"/><div className="filters"><Filter size={16} className="muted"/>{filter('All event types',kind,setKind,['deployment','alert','incident','resolution'])}{filter('All services',service,setService,services)}{filter('All environments',environment,setEnvironment,['Production','Staging','Development'])}</div></div>
    {selected.length?<div className="timeline-groups">{[...groups].map(([day,items])=><div className="timeline-group" key={day}><h3><CalendarDays size={15}/>{day}</h3><div className="timeline-events">{items.map(e=><EventRow event={e} key={e.eventId} onClick={()=>onEvent(e)}/>)}</div></div>)}</div>:<Empty title="No events to display" description="Add records or adjust the filters."/>}
    <div className="table-footer">{selected.length} events · newest first</div>
  </section>
}
