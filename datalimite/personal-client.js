(() => {
  const el = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const code = params.get("c");
  let token = params.get("t"), editing = null, busy = false;
  const editor = el("editor");
  const field = name => editor.elements.namedItem(name);
  const offsets = [...editor.querySelectorAll("[name=offset]")];
  const tell = message => {
    el("status").textContent = message;
    if (message) el("status").focus();
  };
  function changeKey(key) {
    token = key;
    history.replaceState(null,"",location.pathname + (key ? "?t=" + key : ""));
  }
  async function run(task) {
    if (busy) return;
    busy = true;
    tell("");
    try { await task(); }
    catch (e) {
      if (e.denied) {
        changeKey(null);
        el("manager").hidden = el("verify").hidden = true;
        showForm();
      }
      tell(e.notice || "Não foi possível concluir o pedido. Verifique a ligação e tente de novo.");
    } finally { busy = false; }
  }
  async function post(api, data) {
    const headers = { "content-type":"application/json" };
    if (api === "personal") headers.authorization = "Bearer " + token;
    const r = await fetch("/api/" + api, { method:"POST", headers, body:JSON.stringify(data), cache:"no-store" });
    const result = await r.json();
    if (!result.ok) throw { notice:result.error, denied:r.status === 403 && api !== "subscribe" };
    return result;
  }
  function showForm() {
    el("start").hidden = false;
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
    document.head.append(script);
  }
  el("access").onsubmit = event => {
    event.preventDefault();
    const data = new FormData(event.target);
    run(async () => {
      try {
        await post("subscribe", { email:data.get("email"), hp:data.get("hp"), consent:true, personal:true,
          ts:data.get("cf-turnstile-response") });
        tell("Veja o seu email. A ligação é válida durante 30 minutos. Se não chegar, verifique o correio indesejado ou volte a pedir daqui a 10 minutos.");
      } finally { window.turnstile?.reset(); }
    });
  };
  const api = (action, data = {}) => post("personal", { action,...data });
  function reset() {
    editor.reset();
    editing = null;
    el("heading").textContent = "Adicionar data";
    el("cancel").hidden = true;
    el("help").textContent = "Pode preencher os campos diretamente.";
  }
  el("cancel").onclick = reset;
  el("preset").onchange = e => {
    const index = e.target.selectedIndex;
    if (!index) return;
    field("title").value = index === 3 ? "Mensalidade" : e.target.value;
    field("rule").value = index === 3 ? "monthly" : "fortnightly";
    el("help").textContent = index === 3 ? "Escolha na primeira data o dia do mês em que paga." :
      "Escolha o primeiro dia " + (index === 1 ? "do fim de semana." : "da semana de guarda.");
    field("date").focus();
  };
  function render({ dates, pioneer_no }) {
    el("manager").hidden = false;
    el("pioneer").textContent = pioneer_no ?
      "És o pioneiro n.º " + pioneer_no + ": as Datas pessoais ficam grátis para sempre na tua conta." : "";
    el("list").textContent = dates.length ? "" : "Ainda não guardou datas. Adicione a primeira abaixo.";
    for (const item of dates) {
      const row = document.createElement("div");
      row.className = "entry";
      const title = document.createElement("strong"), info = document.createElement("div");
      title.textContent = item.title;
      info.textContent = item.date.split("-").reverse().join("/") + " · " +
        [...field("rule").options].find(o => o.value === item.rule).text + " · " +
        item.offsets.map(n => offsets.find(c => +c.value === n).parentElement.textContent).join(", ");
      const edit = document.createElement("button"), remove = document.createElement("button");
      edit.className = "plain";
      remove.className = "plain danger";
      edit.textContent = "Editar";
      remove.textContent = "Apagar";
      edit.onclick = () => {
        reset();
        editing = item.id;
        el("heading").textContent = "Editar data";
        el("cancel").hidden = false;
        for (const name of ["title","date","rule"]) field(name).value = item[name];
        for (const c of offsets) c.checked = item.offsets.includes(+c.value);
        field("title").focus();
      };
      remove.onclick = () => {
        if (window.confirm("Apagar esta data e todas as suas repetições?")) run(async () => {
          render(await api("remove",{ id:item.id }));
          if (editing === item.id) reset();
          tell("Data apagada.");
        });
      };
      row.append(title,info,edit,remove);
      el("list").append(row);
    }
  }
  editor.onsubmit = event => {
    event.preventDefault();
    const data = new FormData(editor);
    const selected = data.getAll("offset").map(Number);
    if (!selected.length) return tell("Escolha pelo menos um aviso.");
    run(async () => {
      render(await api("save",{ id:editing, title:data.get("title"), date:data.get("date"), rule:data.get("rule"), offsets:selected }));
      reset();
      tell("Data guardada.");
    });
  };
  el("rotate").onclick = () => {
    if (window.confirm("Invalidar as ligações atuais de acesso e de calendário?")) run(async () => {
      changeKey((await api("rotate")).token);
      el("export").hidden = true;
      el("url").value = "";
      tell("Guarde o novo endereço desta página. As ligações anteriores deixaram de funcionar.");
    });
  };
  el("feed").onclick = () => {
    if (window.confirm("Criar uma ligação de leitura e invalidar a ligação de calendário anterior?")) run(async () => {
      el("url").value = location.origin + "/api/personal?feed=" + (await api("feed")).token;
      el("export").hidden = false;
      el("url").select();
    });
  };
  el("erase").onclick = () => {
    if (window.confirm("Apagar definitivamente todas as datas, o email e a inscrição no alerta semanal?")) run(async () => {
      await api("delete-all");
      changeKey(null);
      el("manager").remove();
      tell("Todos os dados da sua inscrição foram apagados.");
    });
  };
  if (code) {
    changeKey(null);
    el("verify").hidden = false;
    el("confirm").onclick = () => run(async () => {
      changeKey((await post("confirm",{code})).token);
      el("verify").hidden = true;
      render(await api("list"));
      tell("Email confirmado. Guarde o endereço desta página para voltar.");
    });
  } else if (token) run(async () => render(await api("list")));
  else showForm();
})();
