// Shared by the two inline scripts, each has its own tsLoad and public key.
export function verification(action) {
  return `
function tsPrep(f){
  if(f._tsr)return;
  f._tsr=1;
  function settle(token){
    f._failed=!token;
    if(f._wait){var done=f._wait;f._wait=null;done(token)}
    else f._tok=token;
  }
  function fail(){settle('');return true}
  tsLoad().then(function(){
    f._id=turnstile.render(f.querySelector('.ts'),{
      sitekey:TSK,action:'${action}',appearance:'interaction-only',
      callback:settle,'expired-callback':fail,'timeout-callback':fail,
      'unsupported-callback':fail,'error-callback':fail
    })
  }).catch(fail)
}
function tsToken(f){
  tsPrep(f);
  if(f._tok){var t=f._tok;f._tok=null;return Promise.resolve(t)}
  if(f._failed)return Promise.resolve('');
  return new Promise(function(ok){
    var timer=setTimeout(function(){f._wait=null;f._failed=true;ok('')},35000);
    f._wait=function(t){clearTimeout(timer);ok(t)}
  })
}
function tsReset(f){
  f._tok=null;
  if(f._id===undefined)return;
  f._failed=false;
  try{turnstile.reset(f._id)}catch(e){f._failed=true}
}`;
}
