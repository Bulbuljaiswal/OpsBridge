import React from 'react';
import {Activity, AlertTriangle, GitBranch, CircleAlert, Clock3, ArrowUpRight, ArrowRight, Network, CheckCircle2, Database} from 'lucide-react';
import {ResponsiveContainer, BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, PieChart, Pie, Cell} from 'recharts';
import {SectionTitle,Empty,EventRow,MatchCard,Pill} from '../components/UI.jsx';
import {duration} from '../format.js';

const chartColors=['#159a92','#f3a64c','#7d86d5'];
export default function Dashboard({overview,onNavigate,onView,onEvent,onCreateMatch,busy,onSeed,dataCount}) {
  const t=overview.totals;
  const cards=[
    {title:'Deployments',value:t.deployments,subtitle:'All recorded releases',icon:GitBranch,color:'teal',page:'deployments'},
    {title:'Active alerts',value:t.activeAlerts,subtitle:'Open or acknowledged',icon:AlertTriangle,color:'amber',page:'alerts'},
    {title:'Open incidents',value:t.openIncidents,subtitle:'Awaiting resolution',icon:CircleAlert,color:'red',page:'incidents'},
    {title:'Mean resolution time',value:duration(t.mttr),subtitle:`Based on ${t.resolvedIncidents} resolved incidents`,icon:Clock3,color:'purple',page:'analytics'}
  ];
  return <>
    {!dataCount&&<div className="onboarding"><div><h2>Your workspace is ready</h2><p>Load a simulated incident scenario or create your first engineering event.</p></div><button className="btn btn-primary" onClick={onSeed} disabled={busy}><Database size={16}/> Load sample data</button></div>}
    <div className="metrics-grid">{cards.map(c=><button className="metric-card" key={c.title} onClick={()=>onNavigate(c.page)}><div className="metric-head"><span className={'metric-icon '+c.color}><c.icon size={18}/></span><ArrowUpRight size={15} className="muted"/></div><span className="metric-label">{c.title}</span><div className="metric-value">{c.value}</div><span className="metric-foot">{c.subtitle}</span></button>)}</div>
    <div className="dashboard-grid">
      <section className="panel activity-panel">
        <SectionTitle title="Engineering activity" subtitle="Daily events · last 7 UTC days" action={<div className="chart-legend">{['Deployments','Alerts','Incidents'].map((x,i)=><span key={x}><i style={{background:chartColors[i]}}/>{x}</span>)}</div>}/>
        <div className="chart-height"><ResponsiveContainer width="100%" height="100%"><BarChart data={overview.days} margin={{top:14,right:6,bottom:0,left:-20}} barGap={3}><CartesianGrid vertical={false} stroke="#e8edeb" strokeDasharray="3 3"/><XAxis dataKey="date" tickFormatter={x=>new Date(x+'T00:00:00Z').toLocaleDateString('en-US',{weekday:'short',timeZone:'UTC'})} tickLine={false} axisLine={false} tick={{fontSize:12,fill:'#788782'}}/><YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{fontSize:12,fill:'#788782'}}/><Tooltip labelFormatter={x=>x+' (UTC)'} cursor={{fill:'#edf4f2'}} contentStyle={{borderRadius:9,border:'1px solid #dde6e3'}}/>{['deployments','alerts','incidents'].map((key,i)=><Bar key={key} dataKey={key} name={['Deployments','Alerts','Incidents'][i]} fill={chartColors[i]} radius={[4,4,0,0]} maxBarSize={28}/>)}</BarChart></ResponsiveContainer></div>
      </section>
      <section className="panel correlation-panel">
        <SectionTitle title="Potential correlations" subtitle="Same service & environment · 30-minute window" action={<span className="count-badge">{t.correlations}</span>}/>
        {overview.matches.length?<div className="matches-stack">{overview.matches.slice(0,2).map(m=><MatchCard key={m.deployment._id+m.alert._id} match={m} compact busy={busy} onCreate={onCreateMatch} onView={id=>onView('incidents',id)}/>)}</div>:<Empty title="No matches detected" description="New events are evaluated by the correlation rules."/>}
        <button className="panel-link" onClick={()=>onNavigate('correlations')}>Explore correlations <ArrowRight size={15}/></button>
      </section>
      <section className="panel timeline-panel">
        <SectionTitle title="Recent events" subtitle="Latest changes across your workspace" action={<button className="text-btn" onClick={()=>onNavigate('timeline')}>Full timeline <ArrowRight size={14}/></button>}/>
        {overview.recent.length?<div>{overview.recent.slice(0,6).map(x=><EventRow key={x.eventId} event={x} onClick={()=>onEvent(x)}/>)}</div>:<Empty/>}
      </section>
      <section className="panel services-panel">
        <SectionTitle title="Service health" subtitle="Based on tracked alerts and incidents"/>
        {overview.services.length?<div className="service-list">{overview.services.slice(0,7).map(s=><div className="service-row" key={s.service+s.environment}><span className="service-icon"><Activity size={16}/></span><div><strong>{s.service}</strong><small>{s.environment}</small></div><span className={'health-dot '+(s.incidents?'red-dot':s.alerts?'amber-dot':'green-dot')}/><span className="service-state">{s.incidents?`${s.incidents} incident${s.incidents>1?'s':''}`:s.alerts?`${s.alerts} alert${s.alerts>1?'s':''}`:'No active events'}</span></div>)}</div>:<Empty/>}
      </section>
    </div>
  </>
}
export function Analytics({overview}) {
  const t=overview.totals, colors=['#e76d61','#e9a54f','#179d89'];
  return <><div className="metrics-grid three">
    {[['Total incidents',t.totalIncidents,CircleAlert],['Resolved incidents',t.resolvedIncidents,CheckCircle2],['Mean resolution time',duration(t.mttr),Clock3]].map(([title,value,Icon])=><div className="metric-card" key={title}><span className="metric-icon teal"><Icon size={18}/></span><span className="metric-label">{title}</span><div className="metric-value">{value}</div></div>)}
  </div><div className="dashboard-grid">
    <section className="panel"><SectionTitle title="Incident status" subtitle="Current incident distribution"/>{t.totalIncidents?<><div className="chart-height"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={overview.incidentBreakdown} dataKey="count" nameKey="status" innerRadius={58} outerRadius={88} paddingAngle={3}>{overview.incidentBreakdown.map((x,i)=><Cell key={x.status} fill={colors[i]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer></div><div className="pie-legend">{overview.incidentBreakdown.map((x,i)=><div key={x.status}><span><i style={{background:colors[i]}}/>{x.status}</span><strong>{x.count}</strong></div>)}</div></>:<Empty/>}</section>
    <section className="panel"><SectionTitle title="Resolution performance" subtitle="Measured from incident event time to resolution"/><div className="resolution-summary"><span>Resolution rate</span><strong>{t.totalIncidents?Math.round(t.resolvedIncidents/t.totalIncidents*100):0}%</strong><div className="progress-track"><div style={{width:(t.totalIncidents?t.resolvedIncidents/t.totalIncidents*100:0)+'%'}}/></div><p>{t.resolvedIncidents} out of {t.totalIncidents} incidents resolved.</p></div><div className="resolution-summary"><span>Mean time to resolve (MTTR)</span><strong>{duration(t.mttr)}</strong><p>{t.mttr===null?'No resolved incidents to measure yet.':'Arithmetic mean of resolution durations, rounded to the nearest minute.'}</p></div></section>
  </div></>
}
