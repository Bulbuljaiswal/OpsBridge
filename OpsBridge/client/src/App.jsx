import React,{useCallback,useEffect,useState} from 'react';
import {Activity,ArrowLeftRight,BarChart3,Boxes,CheckCircle2,ChevronDown,CircleAlert,Clock3,Database,GitBranch,LayoutDashboard,Menu,Plus,RefreshCw,Server,ShieldCheck,TriangleAlert,X} from 'lucide-react';
import {api,write} from './api.js';
import Dashboard,{Analytics} from './pages/Dashboard.jsx';
import Records from './pages/Records.jsx';
import {Correlations,Timeline} from './pages/Investigation.jsx';
import RecordForm from './components/RecordForm.jsx';
import RecordDetail from './components/RecordDetail.jsx';
import {Modal,kindLabel} from './components/UI.jsx';
const pages={
  dashboard:{label:'Overview',title:'Engineering overview',subtitle:'Monitor changes, investigate alerts and resolve incidents.',icon:LayoutDashboard},
  deployments:{label:'Deployments',title:'Deployments',subtitle:'Track software releases across your services.',icon:GitBranch},
  alerts:{label:'Alerts',title:'Alerts',subtitle:'Monitor infrastructure and application alerts.',icon:TriangleAlert},
  incidents:{label:'Incidents',title:'Incidents',subtitle:'Investigate failures and document resolutions.',icon:CircleAlert},
  correlations:{label:'Correlations',title:'Event correlations',subtitle:'Identify potentially related deployments and alerts.',icon:ArrowLeftRight},
  timeline:{label:'Timeline',title:'Unified timeline',subtitle:'See engineering events in chronological context.',icon:Clock3},
  analytics:{label:'Analytics',title:'Resolution analytics',subtitle:'Measure incident status and resolution performance.',icon:BarChart3}
};
const choosePage=()=>pages[location.hash.slice(1)]?location.hash.slice(1):'dashboard';
export default function App(){
  const [page,setPage]=useState(choosePage),[data,setData]=useState(null),[overview,setOverview]=useState(null),[timeline,setTimeline]=useState([]),[mode,setMode]=useState(''),[revision,setRevision]=useState(0),[loading,setLoading]=useState(true),[error,setError]=useState(''),[toast,setToast]=useState(null),[busy,setBusy]=useState(false),[modal,setModal]=useState(null),[menu,setMenu]=useState(false),[createMenu,setCreateMenu]=useState(false);
  const closeModal=useCallback(()=>setModal(null),[]);
  const navigate=page=>{location.hash=page;setPage(page);setMenu(false);setCreateMenu(false);};
  useEffect(()=>{const handler=()=>setPage(choosePage());window.addEventListener('hashchange',handler);return()=>window.removeEventListener('hashchange',handler);},[]);
  const refresh=useCallback(async()=>{
    const [deployments,alerts,incidents,summary,events,health]=await Promise.all(['/deployments','/alerts','/incidents','/overview','/timeline','/health'].map(path=>api(path)));
    setData({deployments,alerts,incidents});setOverview(summary);setTimeline(events);setMode(health.mode);setRevision(x=>x+1);setError('');
  },[]);
  const load=useCallback(async()=>{setLoading(true);setError('');try{await refresh();}catch(e){setError(e.message);}finally{setLoading(false);}},[refresh]);
  useEffect(()=>{load()},[load]);
  useEffect(()=>{if(!toast)return;const timeout=setTimeout(()=>setToast(null),6000);return()=>clearTimeout(timeout);},[toast]);
  const view=(kind,id)=>{
    const record=data?.[kind]?.find(x=>x._id===id);if(record)setModal({type:'detail',kind,record});
    else setToast({type:'error',text:'Record is no longer available. Refresh the workspace.'});
  };
  const eventView=x=>view(({deployment:'deployments',alert:'alerts',incident:'incidents',resolution:'incidents'})[x.kind],x._id);
  const create=kind=>{setModal({type:'form',kind,record:null});setCreateMenu(false);};
  async function mutate(operation,message,{close=true}={}){
    setBusy(true);
    try{
      const result=await operation();
      if(close)setModal(null);
      setToast({type:'success',text:message});
      try{await refresh();}catch(e){setError('Change saved, but refresh failed: '+e.message);}
      return result;
    }finally{setBusy(false);}
  }
  const save=payload=>mutate(()=>write('/'+modal.kind+(modal.record?'/'+modal.record._id:''),modal.record?'PATCH':'POST',payload),modal.record?'Changes saved.':kindLabel[modal.kind]+' created.');
  async function createMatch(match,windowMinutes=30){
    try{
      const record=await mutate(()=>write('/incidents/from-correlation','POST',{deploymentId:match.deployment._id,alertId:match.alert._id,windowMinutes}),'Linked incident created.');
      navigate('incidents');setModal({type:'detail',kind:'incidents',record});
    }catch(e){setToast({type:'error',text:e.message});}
  }
  async function seed(){
    try{await mutate(()=>write('/demo/seed','POST',{}),'Sample scenario loaded.',{close:false});}
    catch(e){setToast({type:'error',text:e.message});}
  }
  const remove=async()=>{try{await mutate(()=>write('/'+modal.kind+'/'+modal.record._id,'DELETE'),'Record deleted.');}catch(e){setToast({type:'error',text:e.message});}};
  const total=data?Object.values(data).reduce((n,items)=>n+items.length,0):0;
  const navGroup=(keys)=>keys.map(key=>{const p=pages[key];return <button key={key} className={'nav-item '+(page===key?'active':'')} onClick={()=>navigate(key)} aria-current={page===key?'page':undefined}><p.icon size={18}/><span>{p.label}</span>{key==='alerts'&&overview?.totals.activeAlerts>0&&<span className="nav-count">{overview.totals.activeAlerts}</span>}</button>});
  return <div className="app-shell">
    {menu&&<div className="mobile-shade" onClick={()=>setMenu(false)}/>}
    <aside className={'sidebar '+(menu?'open':'')}>
      <button className="brand" onClick={()=>navigate('dashboard')}><span className="brand-mark"><Boxes size={25} strokeWidth={2.2}/></span><span><strong>OpsBridge<span className="brand-period">.</span></strong><small>Engineering intelligence</small></span></button>
      <div className="workspace"><span className="workspace-logo"><Server size={17}/></span><div><strong>Engineering</strong><small>Operations workspace</small></div></div>
      <nav aria-label="Primary navigation"><div className="nav-heading">WORKSPACE</div>{navGroup(['dashboard','deployments','alerts','incidents'])}<div className="nav-heading second">INVESTIGATION</div>{navGroup(['correlations','timeline','analytics'])}</nav>
      <div className="sidebar-bottom"><div className="sidebar-note"><ShieldCheck size={17}/><div><strong>Simulated events</strong><small>No live tool connections</small></div></div><div className="sidebar-footer"><span className="avatar">OB</span><div><strong>Local workspace</strong><small>{mode==='mongo'?'MongoDB storage':mode==='demo'?'In-memory demo':'Connecting…'}</small></div></div></div>
    </aside>
    <main className="main-shell">
      <header className="topbar"><div className="breadcrumbs"><button className="icon-btn mobile-menu" aria-label="Open menu" onClick={()=>setMenu(true)}><Menu size={21}/></button><span>Workspace</span><span className="bread-slash">/</span><strong>{pages[page].label}</strong></div><div className="top-actions"><span className={'connection-status '+(error?'disconnected':'')}><i/>{error?'API issue':mode==='mongo'?'Database connected':mode==='demo'?'Demo mode':'Connecting'}</span><button className="icon-btn refresh-btn" onClick={load} disabled={loading||busy} aria-label="Refresh workspace" title="Refresh workspace"><RefreshCw size={17} className={loading?'spinning':''}/></button></div></header>
      <div className="main-content">
        <div className="page-header"><div><div className="eyebrow"><span className="tiny-dot"/> OPERATIONS WORKSPACE</div><h1>{pages[page].title}</h1><p>{pages[page].subtitle}</p></div><div className="page-actions">{['deployments','alerts','incidents'].includes(page)?<button className="btn btn-primary" onClick={()=>create(page)} disabled={!data||busy}><Plus size={18}/> New {kindLabel[page].toLowerCase()}</button>:<div className="create-menu-wrap"><button className="btn btn-primary" onClick={()=>setCreateMenu(x=>!x)} aria-expanded={createMenu} disabled={!data||busy}><Plus size={18}/> Create event <ChevronDown size={15}/></button>{createMenu&&<div className="create-dropdown">{['deployments','alerts','incidents'].map(k=><button onClick={()=>create(k)} key={k}>{kindLabel[k]}</button>)}</div>}</div>}</div></div>
        {error&&<div className="error-box" role="alert">{error} <button className="text-btn" onClick={load}>Retry</button></div>}
        {loading&&!data?<div className="panel loading-panel"><RefreshCw size={20} className="spinning"/> Connecting to OpsBridge…</div>:data&&overview?<div className="page-content">
          {page==='dashboard'&&<Dashboard overview={overview} onNavigate={navigate} onView={view} onEvent={eventView} onCreateMatch={createMatch} busy={busy} onSeed={seed} dataCount={total}/>}
          {['deployments','alerts','incidents'].includes(page)&&<Records key={page} kind={page} records={data[page]} onCreate={create} onView={view}/>}
          {page==='correlations'&&<Correlations revision={revision} onCreate={createMatch} onView={view} busy={busy}/>}
          {page==='timeline'&&<Timeline events={timeline} onEvent={eventView}/>}
          {page==='analytics'&&<Analytics overview={overview}/>}
        </div>:<div className="panel loading-panel">Start the backend API and refresh the workspace.</div>}
        <footer className="main-footer"><span>OpsBridge · Connected Engineering Intelligence Hub</span><span>Connect. Correlate. Resolve.</span></footer>
      </div>
    </main>
    {modal?.type==='form'&&<RecordForm key={modal.kind+(modal.record?._id||'new')} kind={modal.kind} record={modal.record} data={data} onClose={closeModal} onSave={save} busy={busy}/>}
    {modal?.type==='detail'&&<RecordDetail kind={modal.kind} record={modal.record} data={data} onClose={closeModal} onView={view} onEdit={()=>setModal({...modal,type:'form'})} onDelete={()=>setModal({...modal,type:'delete'})}/>}
    {modal?.type==='delete'&&<Modal title="Delete this record?" subtitle="This action cannot be undone." onClose={closeModal}><div className="modal-body"><p>Linked deployments and alerts cannot be deleted until their incident links are removed.</p></div><footer className="modal-footer"><button className="btn btn-outline" onClick={()=>setModal({...modal,type:'detail'})}>Cancel</button><button className="btn btn-danger" disabled={busy} onClick={remove}>Delete record</button></footer></Modal>}
    {toast&&<div className={'toast '+toast.type} role={toast.type==='error'?'alert':'status'}>{toast.type==='success'?<CheckCircle2 size={20}/>:<TriangleAlert size={20}/>}<span>{toast.text}</span><button aria-label="Dismiss notification" onClick={()=>setToast(null)}><X size={16}/></button></div>}
  </div>
}
