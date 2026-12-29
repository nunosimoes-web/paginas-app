// Inlined by both static builds. A provider refusal is never an invitation to post without a token.
export const siteverifyClient = `
async function tsPost(f,m,body,path){
  var changed=false;
  function edit(){changed=true}
  f.addEventListener('input',edit);
  async function send(token){
    body.ts=token;
    if(!token)body.turnstile_unavailable=true;
    m.textContent='A registar…';
    var r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
    return {status:r.status,data:await r.json()};
  }
  try{
    var first=await tsToken(f);
    if(changed || !f.isConnected || !new FormData(f).get('consent'))return {ok:false};
    var result=await send(first);
    if(!first || result.status!==403 || result.data.refresh!==true || changed)return result.data;
    m.textContent='A verificar…';
    tsReset(f);
    var fresh=await tsToken(f);
    if(!fresh || fresh===first || changed || !f.isConnected || !new FormData(f).get('consent'))return result.data;
    return (await send(fresh)).data;
  }finally{f.removeEventListener('input',edit)}
}
`;
