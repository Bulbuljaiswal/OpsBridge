export const titleCase=s=>s.charAt(0).toUpperCase()+s.slice(1);
export const dateTime=s=>s?new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(s)):'—';
export const longDate=s=>s?new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'}).format(new Date(s)):'—';
export const duration=minutes=>minutes==null?'—':minutes<60?`${minutes}m`:`${Math.floor(minutes/60)}h ${minutes%60}m`;
export function localInput(s=new Date().toISOString()){
  const d=new Date(s); return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
}
export const primaryLabel=(kind,x)=>kind==='deployments'?x.version:kind==='alerts'?x.alertType:x.title;
