/* datalimite.pt — widget dos próximos prazos. Dados CC BY 4.0. Uso:
   <div data-datalimite data-sector="empresas" data-n="5"></div>
   <script async src="https://www.datalimite.pt/embed.js"></script>
   Atributos: data-sector (opcional: particulares, empresas, independentes, estudantes, professores, juristas, pais, jovens, investigadores, funcao-publica, condutores, associacoes, escolas, instituicoes-ensino-superior),
   data-n (1 a 15, por omissão 5), data-tema ("claro" ou "escuro"). */
(function () {
  "use strict";
  var BASE = "https://www.datalimite.pt";
  var MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  var NOME = { particulares: "Particulares", empresas: "Empresas", independentes: "Independentes", estudantes: "Estudantes", professores: "Professores", juristas: "Juristas", pais: "Pais", jovens: "Jovens", investigadores: "Investigadores", "funcao-publica": "Função pública", condutores: "Condutores", associacoes: "Associações", escolas: "Escolas", "instituicoes-ensino-superior": "Ensino superior" };
  var data = null, pending = null;
  function load() {
    if (data) return Promise.resolve(data);
    if (!pending) pending = fetch(BASE + "/prazos.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { data = j.prazos || []; return data; });
    return pending;
  }
  function hoje() { var t = new Date(); return Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()); }
  function dias(iso) { var p = iso.split("-"); return Math.round((Date.UTC(+p[0], p[1] - 1, +p[2]) - hoje()) / 864e5); }
  function el(tag, attrs, text) { var e = document.createElement(tag); for (var k in attrs || {}) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; }
  function utm(host, extra) { return "utm_source=embed&utm_medium=widget&utm_campaign=" + encodeURIComponent(host) + (extra || ""); }
  function render(host, prazos) {
    var sector = (host.getAttribute("data-sector") || "").toLowerCase();
    var n = Math.max(1, Math.min(15, parseInt(host.getAttribute("data-n"), 10) || 5));
    var escuro = host.getAttribute("data-tema") === "escuro";
    var site = location.hostname || "desconhecido";
    var itens = [];
    prazos.forEach(function (p) {
      if (sector && (p.sectores || []).indexOf(sector) < 0) return;
      var o = (p.ocorrencias || []).filter(function (x) { return dias(x) >= 0; })[0];
      if (o) itens.push({ p: p, o: o });
    });
    itens.sort(function (a, b) { return a.o < b.o ? -1 : a.o > b.o ? 1 : 0; });
    itens = itens.slice(0, n);
    var root = host.attachShadow ? (host.shadowRoot || host.attachShadow({ mode: "open" })) : host;
    while (root.firstChild) root.removeChild(root.firstChild);
    var cor = escuro ? { fg: "#f3f3f3", mut: "#b8bcc6", bg: "#14161A", ln: "#2c303a" } : { fg: "#14161A", mut: "#5B6170", bg: "#ffffff", ln: "#E6E3DC" };
    root.appendChild(el("style", {}, ".w{font:15px/1.45 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:" + cor.fg + ";background:" + cor.bg + ";border:1px solid " + cor.ln + ";border-radius:12px;padding:14px 16px;max-width:520px}" +
      ".h{font-weight:700;margin:0 0 6px}ul{list-style:none;margin:0;padding:0}li{display:flex;gap:12px;padding:9px 0;border-top:1px solid " + cor.ln + "}" +
      ".d{flex:none;width:46px;text-align:center;line-height:1.1}.d b{display:block;font-size:20px}.d span{font-size:11px;text-transform:uppercase;color:#C8102E;font-weight:700}" +
      "a{color:" + cor.fg + ";text-decoration:none;font-weight:600}a:hover{text-decoration:underline}.m{color:" + cor.mut + ";font-size:13px}.f{margin-top:8px;font-size:12px;color:" + cor.mut + "}.f a{color:" + cor.mut + ";font-weight:400;text-decoration:underline}"));
    var w = el("div", { "class": "w" });
    w.appendChild(el("p", { "class": "h" }, "Próximas datas-limite" + (NOME[sector] ? " · " + NOME[sector] : "")));
    var ul = el("ul");
    itens.forEach(function (it) {
      var x = it.o.split("-"), k = dias(it.o);
      var li = el("li"), d = el("div", { "class": "d" });
      d.appendChild(el("span", {}, MES[+x[1] - 1])); d.appendChild(el("b", {}, String(+x[2])));
      var c = el("div");
      c.appendChild(el("a", { href: BASE + "/" + it.p.id + "/?" + utm(site), target: "_blank", rel: "noopener" }, it.p.titulo));
      c.appendChild(el("div", { "class": "m" }, (k === 0 ? "é hoje" : k === 1 ? "amanhã" : "faltam " + k + " dias") + (it.p.entidade ? " · " + it.p.entidade : "")));
      li.appendChild(d); li.appendChild(c); ul.appendChild(li);
    });
    if (!itens.length) ul.appendChild(el("li", {}, "Sem prazos nos próximos meses."));
    w.appendChild(ul);
    var f = el("div", { "class": "f" });
    f.appendChild(document.createTextNode("Fonte: "));
    f.appendChild(el("a", { href: BASE + "/" + (sector ? "sector/" + sector + "/" : "proximos/") + "?" + utm(site), target: "_blank", rel: "noopener" }, "datalimite.pt"));
    f.appendChild(document.createTextNode(" · "));
    f.appendChild(el("a", { href: BASE + (sector ? "/sector/" + sector + "/" + sector + ".ics" : "/calendario.ics"), rel: "noopener" }, "calendário .ics"));
    w.appendChild(f); root.appendChild(w);
    try { var b = JSON.stringify({ p: "/embed.js", r: site, ev: "embed", utm_source: "embed", utm_medium: "widget", x: sector || "todos" }); navigator.sendBeacon ? navigator.sendBeacon(BASE + "/api/hit", b) : fetch(BASE + "/api/hit", { method: "POST", body: b, keepalive: true }); } catch (e) {}
  }
  function iniciar() {
    var hosts = document.querySelectorAll("[data-datalimite]:not([data-dl-ok])");
    if (!hosts.length) return;
    load().then(function (p) { Array.prototype.forEach.call(hosts, function (h) { h.setAttribute("data-dl-ok", "1"); render(h, p); }); }).catch(function () {
      Array.prototype.forEach.call(hosts, function (h) { if (h.firstChild) return; var a = el("a", { href: BASE + "/proximos/", rel: "noopener" }, "Próximas datas-limite em datalimite.pt"); h.appendChild(a); });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
