export async function api(path, options={}) {
  const response=await fetch('/api'+path,{
    ...options,headers:{...(options.body?{'Content-Type':'application/json'}:{}),...options.headers}
  });
  if (response.status===204) return null;
  const result=await response.json().catch(()=>({message:'The API returned an invalid response.'}));
  if (!response.ok) throw new Error(result.message||`Request failed (${response.status})`);
  return result;
}
export const write=(path,method,body)=>api(path,{method,...(body===undefined?{}:{body:JSON.stringify(body)})});
