export function criarMenu(prefixo) {
function menuMovel(links) {
  return `<button type="button" class="${prefixo}-toggle" aria-label="Menu principal" aria-expanded="false" aria-controls="${prefixo}-links">☰</button><span id="${prefixo}-links">${links}</span>`;
}

const menuCSS = `
.${prefixo}-toggle{display:none}
@media (max-width:820px){
  nav.top{position:relative;display:flex;align-items:center;gap:8px;white-space:nowrap}
  nav.top .cta{margin:0}
  .${prefixo}-toggle{display:block;width:44px;height:44px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink);font:22px/1 system-ui;cursor:pointer}
  #${prefixo}-links{display:none;position:absolute;z-index:1;right:0;top:calc(100% + 6px);min-width:12rem;padding:6px;border:1px solid var(--line);border-radius:12px;background:var(--card);box-shadow:0 6px 16px #14161a14}
  .${prefixo}-toggle[aria-expanded="true"] + #${prefixo}-links{display:block}
  #${prefixo}-links a{display:block;margin:0;padding:11px 14px;color:var(--ink)}
  #${prefixo}-links a:hover{background:var(--paper)}
}
@media (max-width:380px){
  header.top .wrap{gap:6px;padding:0 10px}
  .logo{font-size:17px;gap:4px}
  .logo svg{width:24px}
}
`;

const menuJS = `var toggle=document.querySelector('.${prefixo}-toggle');
function isOpen(){return toggle.getAttribute('aria-expanded')==='true'}
function closeMenu(){toggle.setAttribute('aria-expanded','false')}
toggle.addEventListener('click',function(){toggle.setAttribute('aria-expanded',String(!isOpen()))});
document.addEventListener('keydown',function(e){
  if(e.key==='Escape' && isOpen()){closeMenu();toggle.focus()}
});
function closeOutside(e){
  if(isOpen() && !toggle.parentElement.contains(e.target))closeMenu();
}
document.addEventListener('click',closeOutside);
document.addEventListener('focusin',closeOutside);
window.addEventListener('resize',function(){if(window.innerWidth>820)closeMenu()});
`;
  return { menuMovel, menuCSS, menuJS };
}
