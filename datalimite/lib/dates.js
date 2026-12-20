const midnight = day => Date.parse(day + "T00:00:00Z");
export const plusDays = (day, n) => new Date(midnight(day) + n * 86400000).toISOString().slice(0, 10);

export function validDate({ title, date, rule, offsets }) {
  return typeof title === "string" && title.trim().length && Array.from(title).length <= 80 &&
    !Array.from(title).some(c => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127) &&
    typeof date === "string" && /^[1-9]\d{3}-\d\d-\d\d$/.test(date) &&
    Number.isFinite(midnight(date)) && plusDays(date, 0) === date &&
    ["none","weekly","fortnightly","monthly","yearly"].includes(rule) &&
    Array.isArray(offsets) && offsets.length > 0 && offsets.length === new Set(offsets).size &&
    offsets.every(n => [0,1,3,7].includes(n));
}

// Day arithmetic is on civil dates, never on local instants around the DST jump.
export function occurs({ date, rule }, day) {
  if (day < date) return false;
  if (rule === "weekly" || rule === "fortnightly")
    return ((midnight(day) - midnight(date)) / 86400000) % (rule === "weekly" ? 7 : 14) === 0;
  if (rule === "monthly" || rule === "yearly") {
    if (rule === "yearly" && date.slice(5,7) !== day.slice(5,7)) return false;
    const last = new Date(Date.UTC(+day.slice(0,4), +day.slice(5,7), 0)).getUTCDate();
    return +day.slice(-2) === Math.min(last, +date.slice(-2));
  }
  return date === day;
}

export function due(rows, today) {
  return rows.flatMap(row => JSON.parse(row.offsets).flatMap(offset => {
    const occurrence = plusDays(today, offset);
    return occurs(row, occurrence) ? [{ id: row.id, title: row.title, occurrence, offset }] : [];
  })).sort((a,b) => a.offset - b.offset);
}

function fold(line) {
  let n = 0, out = "";
  const enc = new TextEncoder();
  for (const c of line) {
    const size = enc.encode(c).length;
    if (n + size > 75) { out += "\r\n "; n = 1; }
    out += c;
    n += size;
  }
  return out;
}

export function calendar(rows) {
  const lines = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//datalimite.pt//Datas pessoais//PT","CALSCALE:GREGORIAN"];
  for (const { id, title, date, created_at, rule } of rows) {
    const day = +date.slice(-2);
    // Last eligible day implements month-end clamping even for 29 February.
    const monthDay = "BYMONTHDAY=" + Array.from({length: day - Math.min(day,28) + 1}, (_,i) => day-i).join(",") + ";BYSETPOS=-1";
    const repeat = { weekly:"WEEKLY", fortnightly:"WEEKLY;INTERVAL=2", monthly:"MONTHLY;" + monthDay,
      yearly:"YEARLY;BYMONTH=" + Number(date.slice(5,7)) + ";" + monthDay }[rule];
    lines.push("BEGIN:VEVENT", "UID:personal-" + id + "@datalimite.pt",
      "DTSTAMP:" + created_at.replace(" ","T").replace(/[-:]/g,"") + "Z",
      "DTSTART;VALUE=DATE:" + date.replaceAll("-",""),
      "SUMMARY:" + title.replace(/[\\,;]/g, c => "\\" + c));
    if (repeat) lines.push("RRULE:FREQ=" + repeat);
    lines.push("END:VEVENT");
  }
  return [...lines,"END:VCALENDAR",""].map(fold).join("\r\n");
}
