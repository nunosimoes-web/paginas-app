// datalimite.pt: interface da ferramenta /contar-prazo-judicial/. Corre no browser; não envia os dados escritos.
import { contarPrazo } from "./prazo-judicial.mjs";

const $ = (id) => document.getElementById(id);
const dados = JSON.parse($("dados").textContent);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const dia = (s) => new Date(s + "T00:00:00Z").toLocaleDateString("pt-PT", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const regras = (rs) => rs.map((r) => `<a href="${esc(r.url)}">${esc(r.ref)}</a>`).join("; ");
const classe = { suspensao: "s", transferencia: "t", fim: "f" };

function linha(p) {
  const quando = p.ate && p.ate !== p.data ? `${dia(p.data)} a ${dia(p.ate)}` : dia(p.data);
  const col = p.tipo === "regime" ? "" : quando;
  return `<tr class="${classe[p.tipo] || ""}"><td>${esc(col)}</td><td>${esc(p.texto)}</td><td class="reg">${regras(p.regras)}</td></tr>`;
}

function mostrar(r) {
  const el = $("res");
  if (!r.ok) {
    el.innerHTML = `<p class="erro">${esc(r.erro)}</p>`;
    return;
  }
  const ex = r.excecao
    ? `<div class="aviso" role="alert"><h2>${esc(r.excecao.titulo)}</h2><p>${esc(r.excecao.texto)} <span>(${regras(r.excecao.regras)})</span></p></div>`
    : "";
  el.innerHTML = `<p class="dia-fim" tabindex="-1" id="fim">${esc(r.resumo)}</p>${ex}
<details class="det" open><summary>Contagem dia a dia, com a regra de cada passo</summary>
<table class="passos"><thead><tr><th scope="col">Data</th><th scope="col">O que acontece</th><th scope="col">Regra</th></tr></thead><tbody>${r.passos.map(linha).join("")}</tbody></table></details>
<h2>Antes de confiar neste resultado</h2><ul class="notas">${r.avisos.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>`;
  $("fim").focus({ preventScroll: false });
}

function medir() {
  // Só em produção, sem cookies e sem enviar o que foi escrito: apenas que houve um cálculo.
  if (!/^(www\.)?datalimite\.pt$/.test(location.hostname)) return;
  try {
    const b = JSON.stringify({ p: location.pathname, r: "", ev: "view", utm_campaign: "calculo" });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/hit", b);
    else fetch("/api/hit", { method: "POST", body: b, keepalive: true });
  } catch {}
}

$("f").addEventListener("submit", (e) => {
  e.preventDefault();
  const dias = $("dias").value.trim() === "" ? NaN : Number($("dias").value);
  mostrar(contarPrazo({
    inicio: $("inicio").value, dias, regiao: $("regiao").value, municipio: $("concelho").value, urgente: $("urgente").checked,
  }, dados));
  medir();
});
