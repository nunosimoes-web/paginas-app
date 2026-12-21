// Pass the actual .next/BUILD_ID from each image. Never infer it from page text.
function checkId(id) {
  if (!/^[\w-]+$/.test(id) || typeof id !== "string") throw Error("Invalid Next build ID");
}

// An asset can move only inside its build directory, or change its own
// filename hash when both inventories prove the same bytes and logical path.
function assetKey(path, id) {
  if (!path.startsWith("/_next/static/")) return path;
  return path.replace("/_next/static/" + id + "/", "/_next/static/<BUILD>/")
    .replace(/(\/[^/]+-)[0-9a-f]{16}(?=\.(?:css|js)$)/, "$1<HASH>");
}

export function matchAssets(before, after, ids) {
  ids.forEach(checkId);
  const index = (files, id) => {
    const rows = new Map();
    for (const [path, digest] of files) {
      const key = assetKey(path, id);
      if (rows.has(key) || !/^[a-f0-9]{64}$/.test(digest)) throw Error("Ambiguous asset inventory");
      rows.set(key, {path, digest});
    }
    return rows;
  };
  const old = index(before, ids[0]);
  const next = index(after, ids[1]);
  if (old.size !== next.size) throw Error("Asset count changed");
  const moves = new Map();
  for (const [key, file] of old) {
    const target = next.get(key);
    if (target?.digest !== file.digest) throw Error("Asset missing or changed");
    if (file.path !== target.path) moves.set(file.path, target.path);
  }
  return moves;
}

// Canonicalize the random Cloudflare key, preserving every address byte.
function email(token) {
  const bytes = Buffer.from(token, "hex");
  return bytes.subarray(1).map(byte => byte ^ bytes[0]).toString("hex");
}

function normalize(body, id, paths) {
  // Latin-1 maps every byte reversibly. Do not serialize the parsed DOM.
  return body.toString("latin1").replace(
    /<!--[^]*?-->|<script\b[^>]*>[^]*?<\/script>|<[a-zA-Z][^>]*>/g,
    tag => {
      if (tag.startsWith("<!--")) return tag;
      if (tag.startsWith("<script>self.__next_f.push([1,")) {
        const field = '\\"b\\":\\"' + id + '\\"';
        return tag.replace(field, '\\"b\\":\\"<BUILD>\\"');
      }
      return tag.replace(/^[^>]+/, start => start
        .replace(/(\s(?:data-cfemail="|href="\/cdn-cgi\/l\/email-protection#))((?:[\da-fA-F]{2}){2,})(?=")/g,
          (_, prefix, token) => prefix + email(token))
        .replace(/(\s(?:src|href)=")(\/_next\/static\/[^"?#]+)(?=")/g,
          (_, prefix, path) => prefix + (paths.get(path) ?? path)));
    });
}

export function compare(before, after, ids, moves = new Map()) {
  ids.forEach(checkId);
  if (before.status !== after.status || before.location !== after.location || before.type !== after.type) return false;
  if (before.body.equals(after.body)) return true;
  if (!/^text\/html(?:;|$)/i.test(before.type)) return false;
  return normalize(before.body, ids[0], moves) === normalize(after.body, ids[1], new Map());
}
