import { manage, feed } from "../../lib/personal.js";
import { calendar } from "../../lib/dates.js";

const headers = { "cache-control":"private, no-store", "x-robots-tag":"noindex", "referrer-policy":"no-referrer" };

export async function onRequestPost({ request, env }) {
  const token = request.headers.get("authorization")?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
  const result = await manage(env.DB, token, await request.json().catch(() => null));
  return Response.json(result.body, { status:result.status, headers });
}

export async function onRequestGet({ request, env }) {
  const rows = await feed(env.DB, new URL(request.url).searchParams.get("feed"));
  return rows ? new Response(calendar(rows), { headers:{...headers, "content-type":"text/calendar; charset=utf-8",
    "content-disposition":'inline; filename="datas-pessoais.ics"'} }) : new Response(null,{status:404,headers});
}
