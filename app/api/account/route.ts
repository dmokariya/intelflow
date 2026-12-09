import { env } from "cloudflare:workers";
import { currentUser, sessionCookie } from "../../../lib/user-auth";

export const dynamic = "force-dynamic";

function safePhoto(value: unknown, fallback: string) {
  if (typeof value !== "string") return fallback;
  if (!value) return "";
  if (/^https:\/\/\S+$/i.test(value) && value.length <= 1500) return value;
  if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(value) && value.length <= 700_000) return value;
  return "";
}

export async function PATCH(request: Request) {
  const user = await currentUser(request); if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const body = await request.json().catch(() => ({})) as { name?: string; title?: string; photo?: string; interests?: string[] };
  const name = String(body.name ?? user.name).trim().slice(0, 80); const title = String(body.title ?? user.title).trim().slice(0, 80);
  const photo = safePhoto(body.photo, user.photo);
  if (!name) return Response.json({ error: "Name is required." }, { status: 400 });
  if (body.photo !== undefined && body.photo !== "" && !photo) {
    return Response.json({ error: "Use a PNG, JPEG or WebP image under 500 KB, or an https image URL." }, { status: 400 });
  }
  const interests = Array.isArray(body.interests)
    ? body.interests.slice(0, 20).map((item) => String(item).trim().slice(0, 40)).filter(Boolean)
    : user.interests;
  const db = (env as unknown as { DB: D1Database }).DB; await db.prepare("UPDATE users SET name=?, title=?, photo=?, interests=?, updated_at=?, last_seen_at=? WHERE id=?").bind(name, title, photo, JSON.stringify(interests), Date.now(), Date.now(), user.id).run();
  return Response.json({ profile: { ...user, name, title, photo, interests } });
}
export async function DELETE(request: Request) {
  const user = await currentUser(request); if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const db = (env as unknown as { DB: D1Database }).DB; const now = Date.now();
  await db.batch([db.prepare("DELETE FROM user_saves WHERE user_id=?").bind(user.id), db.prepare("UPDATE user_events SET user_id=NULL WHERE user_id=?").bind(user.id), db.prepare("UPDATE users SET email='', name='', title='', photo='', interests='[]', deleted_at=?, updated_at=? WHERE id=?").bind(now, now, user.id)]);
  return Response.json({ ok: true }, { headers: { "Set-Cookie": `${sessionCookie}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` } });
}
