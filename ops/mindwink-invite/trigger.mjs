import worker from "./worker.mjs";
export default {
  async fetch(request, env) {
    if(request.method!=="POST" || new URL(request.url).pathname!=="/sync" ||
       !env.TRIGGER || request.headers.get("authorization")!=="Bearer "+env.TRIGGER)
      return new Response(null,{status:404});
    await worker.scheduled(null,env);
    return new Response(null,{status:204});
  }
};
