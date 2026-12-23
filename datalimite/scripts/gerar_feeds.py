#!/usr/bin/env python3
"""Gera RSS 2.0 + JSON Feed do datalimite.pt a partir de prazos.json.
Uso: python3 gerar_feeds.py [prazos.json] [pasta_saida]
Sem dependências. Saída espelha os caminhos do site:
  feed.xml, feed.json, sector/<sector>/feed.xml
Desenho: 1 item por próxima ocorrência futura (máx. 50), ordenado por data.
pubDate = data do prazo menos 14 dias (janela de aviso): leitores RSS
mostram o item quando entra na janela; guid estável id+data evita duplicados.
Links levam UTM utm_source=rss para medir no /api/hit existente.
"""
import json, sys, os, html
from datetime import date, timedelta
from email.utils import format_datetime
from datetime import datetime, timezone

BASE = "https://www.datalimite.pt"
SECTORES = {
 "particulares":"Particulares e famílias","empresas":"Empresas e empresários",
 "independentes":"Trabalhadores independentes","estudantes":"Estudantes",
 "professores":"Professores","pais":"Pais","juristas":"Juristas e advogados",
 "investigadores":"Investigadores","funcao-publica":"Função pública",
 "jovens":"Jovens","condutores":"Condutores","associacoes":"Associações",
 "escolas":"Escolas","instituicoes-ensino-superior":"Instituições de ensino superior"}

def itens(prazos, sector=None, hoje=None, limite=50):
    hoje = hoje or date.today(); out=[]
    for p in prazos:
        if sector and sector not in (p.get("sectores") or []): continue
        fut=[o for o in (p.get("ocorrencias") or []) if o >= hoje.isoformat()]
        if fut: out.append((fut[0], p))
    return sorted(out, key=lambda x:(x[0], x[1]["titulo"]))[:limite]

def utm(sector): return f"utm_source=rss&utm_medium=feed&utm_campaign={sector or 'todos'}"

def rss(prazos, sector, hoje):
    titulo = "datalimite.pt — próximos prazos" + (f" · {SECTORES[sector]}" if sector else " em Portugal")
    link = f"{BASE}/sector/{sector}/" if sector else f"{BASE}/proximos/"
    self_url = f"{BASE}/sector/{sector}/feed.xml" if sector else f"{BASE}/feed.xml"
    its=[]
    for data_iso,p in itens(prazos,sector,hoje):
        d=date.fromisoformat(data_iso); faltam=(d-hoje).days
        pub=datetime.combine(d-timedelta(days=14), datetime.min.time(), tzinfo=timezone.utc)
        desc=(f"{p.get('resposta','')} Faltam {faltam} dias. "
              f"Entidade: {p.get('entidade','')}. Quem: {p.get('quem','')} "
              f"Consequência: {p.get('consequencia','')} "
              f"Fonte oficial: {p.get('fonte_nome','')} — {p.get('fonte_url','')}")
        its.append(f"""  <item>
   <title>{html.escape(p['titulo'])} — {data_iso}</title>
   <link>{html.escape(p['url']+'?'+utm(sector))}</link>
   <guid isPermaLink="false">{p['id']}-{data_iso}@datalimite.pt</guid>
   <pubDate>{format_datetime(pub)}</pubDate>
   <description>{html.escape(desc)}</description>
   <category>{html.escape(p.get('entidade',''))}</category>
  </item>""")
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
 <channel>
  <title>{html.escape(titulo)}</title>
  <link>{link}</link>
  <atom:link href="{self_url}" rel="self" type="application/rss+xml"/>
  <description>Datas-limite oficiais em Portugal, com fonte oficial. Cada item entra no feed 14 dias antes do prazo. Dados CC BY 4.0, fonte: datalimite.pt.</description>
  <language>pt-PT</language>
  <lastBuildDate>{format_datetime(datetime.combine(hoje, datetime.min.time(), tzinfo=timezone.utc))}</lastBuildDate>
{chr(10).join(its)}
 </channel>
</rss>
"""

def json_feed(prazos, hoje):
    return json.dumps({
      "version":"https://jsonfeed.org/version/1.1",
      "title":"datalimite.pt — próximos prazos em Portugal",
      "home_page_url":f"{BASE}/proximos/","feed_url":f"{BASE}/feed.json",
      "language":"pt-PT",
      "items":[{"id":f"{p['id']}-{d}","url":f"{p['url']}?{utm(None)}",
        "title":f"{p['titulo']} — {d}",
        "content_text":f"{p.get('resposta','')} Entidade: {p.get('entidade','')}. Fonte oficial: {p.get('fonte_url','')}",
        "date_published":(date.fromisoformat(d)-timedelta(days=14)).isoformat()+"T08:30:00+00:00",
        "tags":p.get("sectores") or []} for d,p in itens(prazos,None,hoje)]
    }, ensure_ascii=False, indent=1)

def main():
    src = sys.argv[1] if len(sys.argv)>1 else "prazos.json"
    out = sys.argv[2] if len(sys.argv)>2 else "deploy"
    dados=json.load(open(src,encoding="utf-8")); prazos=dados["prazos"]
    hoje=date.today(); os.makedirs(out,exist_ok=True)
    open(f"{out}/feed.xml","w",encoding="utf-8").write(rss(prazos,None,hoje))
    open(f"{out}/feed.json","w",encoding="utf-8").write(json_feed(prazos,hoje))
    n=2
    for s in SECTORES:
        os.makedirs(f"{out}/sector/{s}",exist_ok=True)
        open(f"{out}/sector/{s}/feed.xml","w",encoding="utf-8").write(rss(prazos,s,hoje)); n+=1
    print(f"OK: {n} feeds gerados em {out}/ a partir de {len(prazos)} prazos ({dados.get('atualizado')})")

if __name__=="__main__": main()
