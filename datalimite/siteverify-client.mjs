// Inlined by both static builds. A provider refusal is never an invitation to post without a token.
export const siteverifyClient = `
async function tsPost(f,m,body,path){
  var changed=false;
  function edit(){changed=true}
  f.addEventListener('input',edit);
  async function send(token){
    body.ts=token;
    m.textContent='A registar…';
    var r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
    return {status:r.status,data:await r.json()};
  }
  try{
    var first=await tsToken(f);
    var result=await send(first);
    if(result.status!==403 || result.data.refresh!==true || changed)return result.data;
    m.textContent='A verificar…';
    tsReset(f);
    var fresh=await new Promise(function(resolve){
      var timer=setTimeout(function(){f._w=[];resolve(null)},30000);
      tsToken(f).then(function(t){clearTimeout(timer);resolve(t)},function(){clearTimeout(timer);resolve(null)});
    });
    if(!fresh || fresh===first || changed || !f.isConnected || !new FormData(f).get('consent'))return result.data;
    return (await send(fresh)).data;
  }finally{f.removeEventListener('input',edit)}
}
`;
