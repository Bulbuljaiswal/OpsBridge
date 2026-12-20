import React,{useMemo,useState} from 'react';
import {ChevronRight,Plus,Filter} from 'lucide-react';
import {Pill,SearchBox,Empty,kindLabel,kindIcons} from '../components/UI.jsx';
import {dateTime,primaryLabel} from '../format.js';
export default function Records({kind,records,onCreate,onView}) {
  const [query,setQuery]=useState(''),[service,setService]=useState(''),[status,setStatus]=useState(''),[environment,setEnvironment]=useState(''),[level,setLevel]=useState('');
  const statuses=kind==='deployments'?['Succeeded','Failed','Running','Rolled back']:kind==='alerts'?['Open','Acknowledged','Resolved']:['Open','Investigating','Resolved'];
  const levels=kind==='alerts'?['Critical','High','Warning','Info']:kind==='incidents'?['P1','P2','P3','P4']:[];
  const services=[...new Set(records.map(x=>x.service))].sort();
  const results=useMemo(()=>records.filter(x=>{
    const matches=['service','description','title','version','alertType','source','assignee'].some(k=>String(x[k]??'').toLowerCase().includes(query.toLowerCase().trim()));
    return matches&&(!service||x.service===service)&&(!status||x.status===status)&&(!environment||x.environment===environment)&&(!level||(x.severity||x.priority)===level);
  }),[records,query,service,status,environment,level]);
  const Icon=kindIcons[kind];
  const filter=(label,value,set,choices)=><select className="filter" aria-label={label} value={value} onChange={e=>set(e.target.value)}><option value="">{label}</option>{choices.map(x=><option key={x}>{x}</option>)}</select>;
  const clear=()=>{setQuery('');setService('');setStatus('');setEnvironment('');setLevel('');};
  return <section className="panel records-panel">
    <div className="records-toolbar"><SearchBox value={query} onChange={setQuery} placeholder={`Search ${kind}…`}/><div className="filters"><Filter size={16} className="muted"/>{filter('All services',service,setService,services)}{filter('All statuses',status,setStatus,statuses)}{filter('All environments',environment,setEnvironment,['Production','Staging','Development'])}{levels.length>0&&filter(kind==='alerts'?'All severities':'All priorities',level,setLevel,levels)}{(query||service||status||environment||level)&&<button className="text-btn" onClick={clear}>Clear</button>}</div></div>
    {results.length?<div className="table-scroll"><table><thead><tr><th>{kind==='deployments'?'Release':kind==='alerts'?'Alert':'Incident'}</th><th>Service</th><th>Environment</th>{kind!=='deployments'&&<th>{kind==='alerts'?'Severity':'Priority'}</th>}<th>Status</th><th>{kind==='incidents'?'Assignee':'Source'}</th><th>Event time</th><th><span className="sr-only">Details</span></th></tr></thead><tbody>{results.map(x=><tr key={x._id} onClick={()=>onView(kind,x._id)}><td><div className="record-title"><span className="record-symbol"><Icon size={17}/></span><button className="record-button" onClick={e=>{e.stopPropagation();onView(kind,x._id)}}>{primaryLabel(kind,x)}{kind==='incidents'&&x.relatedDeploymentId&&<small>Linked incident</small>}</button></div></td><td>{x.service}</td><td><span className="env">{x.environment}</span></td>{kind!=='deployments'&&<td><Pill value={x.severity||x.priority}/></td>}<td><Pill value={x.status}/></td><td>{kind==='incidents'?x.assignee||'Unassigned':x.source}</td><td className="date-column">{dateTime(x.timestamp)}</td><td><ChevronRight size={15} className="muted"/></td></tr>)}</tbody></table></div>:<Empty title={records.length?'No matching records':`No ${kind} yet`} description={records.length?'Try changing your filters.':`Add your first ${kindLabel[kind].toLowerCase()} to start tracking events.`} action={!records.length?<button className="btn btn-primary" onClick={()=>onCreate(kind)}><Plus size={16}/> Add {kindLabel[kind].toLowerCase()}</button>:<button className="btn btn-outline" onClick={clear}>Clear filters</button>}/>}
    <div className="table-footer">Showing {results.length} of {records.length} {kind}</div>
  </section>
}
