import fs from "node:fs/promises";
import path from "node:path";

// Object storage. Uses Supabase Storage when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set,
// otherwise a local folder (development only; files are served by /media/[...key]).
const SB_URL = process.env.SUPABASE_URL?.replace(/\/$/, "");
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUCKET = process.env.SUPABASE_BUCKET || "media";
const PRIVATE_BUCKET = process.env.SUPABASE_PRIVATE_BUCKET || "evidence";
const LOCAL = path.join(process.cwd(), ".uploads");
const LOCAL_PRIVATE = path.join(process.cwd(), ".uploads-private"); // never served by /media
const useSupabase = () => !!(SB_URL && SB_KEY);

function assertConfigured() {
  if (!useSupabase() && process.env.NODE_ENV === "production") throw new Error("Photo storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
}

export async function putObject(key: string, body: Buffer, contentType: string, opts: { private?: boolean } = {}) {
  assertConfigured();
  if (useSupabase()) {
    const r = await fetch(`${SB_URL}/storage/v1/object/${opts.private ? PRIVATE_BUCKET : BUCKET}/${key}`, {
      method: "POST", headers: { Authorization: `Bearer ${SB_KEY}`, "Content-Type": contentType, "x-upsert": "false", "Cache-Control": opts.private ? "private, max-age=0" : "31536000" }, body: new Uint8Array(body),
    });
    if (!r.ok) throw new Error(`Upload failed (${r.status})`);
    return;
  }
  const file = path.join(opts.private ? LOCAL_PRIVATE : LOCAL, key);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, body);
}

export async function deleteObject(key: string, opts: { private?: boolean } = {}) {
  if (useSupabase()) { await fetch(`${SB_URL}/storage/v1/object/${opts.private ? PRIVATE_BUCKET : BUCKET}/${key}`, { method: "DELETE", headers: { Authorization: `Bearer ${SB_KEY}` } }); return; }
  await fs.rm(path.join(opts.private ? LOCAL_PRIVATE : LOCAL, key), { force: true });
}

/** Short-lived link to a private object. Locally it is /api/evidence/..., which checks the signed-in user. */
export async function signedUrl(key: string, seconds = 600): Promise<string> {
  if (!useSupabase()) return `/api/evidence/${key}`;
  const r = await fetch(`${SB_URL}/storage/v1/object/sign/${PRIVATE_BUCKET}/${key}`, {
    method: "POST", headers: { Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn: seconds }),
  });
  if (!r.ok) throw new Error(`Could not sign photo link (${r.status})`);
  const { signedURL } = await r.json() as { signedURL: string };
  return `${SB_URL}/storage/v1${signedURL}`;
}

/** Public URL. Supabase serves from its own domain; local files come from /media. */
export function publicUrl(key: string) {
  return useSupabase() ? `${SB_URL}/storage/v1/object/public/${BUCKET}/${key}` : `/media/${key}`;
}

export async function readLocal(key: string, opts: { private?: boolean } = {}) {
  const root = opts.private ? LOCAL_PRIVATE : LOCAL;
  const safe = path.normalize(key).replace(/^(\.\.(\/|\\|$))+/, "");
  const file = path.join(root, safe);
  if (!file.startsWith(root + path.sep)) return null;
  try { return await fs.readFile(file); } catch { return null; }
}
