// Cron only. Retry the last seven UTC days without double counting.
const worker = {
  async scheduled(_event, env) {
    const response = await fetch("https://mindwink.cognixhub.com/api/metrics/plus-invite", {
      headers: { "x-invite-key": env.INVITE_KEY }, redirect: "error",
    });
    if (!response.ok) throw new Error("Invite totals unavailable");
    const rows = await response.json();
    if (!Array.isArray(rows) || !rows.length || rows.length > 14) throw new Error("Bad totals");
    await env.DB.batch(rows.map(({ day, event, total }) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) ||
          !["plus_third_view", "plus_third_click"].includes(event) ||
          !Number.isSafeInteger(total) || total < 0) throw new Error("Invalid counter");
      return env.DB.prepare(
        "INSERT INTO daily_counts(day,project,event,total) VALUES(?,'mindwink',?,?) " +
        "ON CONFLICT(day,project,event) DO UPDATE SET total=excluded.total WHERE excluded.total > daily_counts.total"
      ).bind(day, event, total);
    }));
  },
};
export default worker;
