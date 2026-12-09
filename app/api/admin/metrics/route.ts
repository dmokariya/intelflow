import { env } from "cloudflare:workers";
import { currentUser, isAdmin } from "../../../../lib/user-auth";
export const dynamic = "force-dynamic";

const IST = "'+330 minutes'";
const links = "WITH links AS (SELECT anonymous_id, MIN(user_id) user_id FROM user_events WHERE user_id IS NOT NULL AND anonymous_id IS NOT NULL AND anonymous_id<>'' GROUP BY anonymous_id) ";
const person = "COALESCE(e.user_id, l.user_id, e.anonymous_id)";
const fromPerson = "FROM user_events e LEFT JOIN links l ON l.anonymous_id=e.anonymous_id ";

export async function GET(request: Request) {
  const user = await currentUser(request); if (!user || !isAdmin(user)) return Response.json({ error: "Administrator access required." }, { status: 403 });
  const db = (env as unknown as { DB: D1Database }).DB;
  const day = 86_400_000; const now = Date.now(); const since7 = now - 7 * day; const since30 = now - 30 * day;
  const q = async (sql: string, ...args: unknown[]) => db.prepare(sql).bind(...args).first<Record<string, number | string>>();
  const [users, newUsers7, signIns7, dau, wau, mau, events7, views7, saves7, storyArcs7, shareStarts7, shares7, sources7, refresh7, returning, depth, d1Retention, d7Retention] = await Promise.all([
    q("SELECT COUNT(*) value FROM users WHERE deleted_at IS NULL"),
    q("SELECT COUNT(*) value FROM users WHERE deleted_at IS NULL AND created_at>=?", since7),
    q("SELECT COUNT(*) value FROM user_events WHERE event_name='signed_in' AND occurred_at>=?", since7),
    q(`${links}SELECT COUNT(DISTINCT ${person}) value ${fromPerson}WHERE e.occurred_at>=?`, now - day),
    q(`${links}SELECT COUNT(DISTINCT ${person}) value ${fromPerson}WHERE e.occurred_at>=?`, since7),
    q(`${links}SELECT COUNT(DISTINCT ${person}) value ${fromPerson}WHERE e.occurred_at>=?`, since30),
    q("SELECT COUNT(*) value FROM user_events WHERE occurred_at>=?", since7),
    q("SELECT COUNT(*) value FROM user_events WHERE event_name='story_viewed' AND occurred_at>=?", since7),
    q("SELECT COUNT(*) value FROM user_events WHERE event_name='story_saved' AND occurred_at>=?", since7),
    q("SELECT COUNT(*) value FROM user_events WHERE event_name='storyarc_opened' AND occurred_at>=?", since7),
    q("SELECT COUNT(*) value FROM user_events WHERE event_name='share_started' AND occurred_at>=?", since7),
    q("SELECT COUNT(*) value FROM user_events WHERE event_name IN ('share_completed','share_downloaded') AND occurred_at>=?", since7),
    q("SELECT COUNT(*) value FROM user_events WHERE event_name='source_opened' AND occurred_at>=?", since7),
    q("SELECT COUNT(*) value FROM user_events WHERE event_name='feed_refreshed' AND occurred_at>=?", since7),
    q(`${links}SELECT COUNT(*) value FROM (SELECT ${person} person ${fromPerson}WHERE e.occurred_at>=? GROUP BY person HAVING COUNT(DISTINCT date(e.occurred_at/1000,'unixepoch',${IST}))>=2)`, since7),
    q("SELECT ROUND(AVG(c),1) value FROM (SELECT session_id,COUNT(*) c FROM user_events WHERE occurred_at>=? AND session_id IS NOT NULL AND session_id<>'' GROUP BY session_id)", since7),
    q(`WITH links AS (SELECT anonymous_id, MIN(user_id) user_id FROM user_events WHERE user_id IS NOT NULL AND anonymous_id IS NOT NULL AND anonymous_id<>'' GROUP BY anonymous_id), first_seen AS (SELECT COALESCE(e.user_id,l.user_id,e.anonymous_id) person, MIN(e.occurred_at) first_at FROM user_events e LEFT JOIN links l ON l.anonymous_id=e.anonymous_id GROUP BY person) SELECT ROUND(100.0*AVG(CASE WHEN EXISTS(SELECT 1 FROM user_events e2 LEFT JOIN links l2 ON l2.anonymous_id=e2.anonymous_id WHERE COALESCE(e2.user_id,l2.user_id,e2.anonymous_id)=f.person AND date(e2.occurred_at/1000,'unixepoch',${IST})=date(f.first_at/1000,'unixepoch',${IST},'+1 day')) THEN 1 ELSE 0 END),1) value FROM first_seen f WHERE first_at BETWEEN ? AND ?`, since30, now - day),
    q(`WITH links AS (SELECT anonymous_id, MIN(user_id) user_id FROM user_events WHERE user_id IS NOT NULL AND anonymous_id IS NOT NULL AND anonymous_id<>'' GROUP BY anonymous_id), first_seen AS (SELECT COALESCE(e.user_id,l.user_id,e.anonymous_id) person, MIN(e.occurred_at) first_at FROM user_events e LEFT JOIN links l ON l.anonymous_id=e.anonymous_id GROUP BY person) SELECT ROUND(100.0*AVG(CASE WHEN EXISTS(SELECT 1 FROM user_events e2 LEFT JOIN links l2 ON l2.anonymous_id=e2.anonymous_id WHERE COALESCE(e2.user_id,l2.user_id,e2.anonymous_id)=f.person AND date(e2.occurred_at/1000,'unixepoch',${IST})=date(f.first_at/1000,'unixepoch',${IST},'+7 day')) THEN 1 ELSE 0 END),1) value FROM first_seen f WHERE first_at BETWEEN ? AND ?`, now - 90 * day, now - 7 * day),
  ]);
  const [topics, feedback, platforms, recent, userRows] = await Promise.all([
    db.prepare("SELECT topic,COUNT(*) value FROM user_events WHERE topic IS NOT NULL AND topic<>'' AND occurred_at>=? GROUP BY topic ORDER BY value DESC LIMIT 8").bind(since7).all(),
    db.prepare("SELECT json_extract(properties,'$.reason') reason,COUNT(*) value FROM user_events WHERE event_name='scroll_feedback' AND occurred_at>=? GROUP BY reason ORDER BY value DESC").bind(since7).all(),
    db.prepare("SELECT COALESCE(json_extract(properties,'$.platform'),'web') platform,COUNT(*) value FROM user_events WHERE occurred_at>=? GROUP BY platform ORDER BY value DESC").bind(since7).all(),
    db.prepare("SELECT e.event_name,e.story_id,e.topic,e.occurred_at,u.name user_name,u.email user_email FROM user_events e LEFT JOIN users u ON u.id=e.user_id ORDER BY e.occurred_at DESC LIMIT 100").all(),
    db.prepare("SELECT u.id,u.name,u.email,u.photo,u.created_at,u.last_seen_at,COUNT(e.id) action_count,COUNT(DISTINCT CASE WHEN e.event_name='story_viewed' THEN e.story_id END) stories_viewed,MAX(e.occurred_at) last_action_at FROM users u LEFT JOIN user_events e ON e.user_id=u.id WHERE u.deleted_at IS NULL GROUP BY u.id ORDER BY u.last_seen_at DESC LIMIT 100").all(),
  ]);
  const shareStarts = Number(shareStarts7?.value || 0), completedShares = Number(shares7?.value || 0);
  return Response.json({
    kpis: {
      users: users?.value || 0, newUsers7: newUsers7?.value || 0, signIns7: signIns7?.value || 0,
      dau: dau?.value || 0, wau: wau?.value || 0, mau: mau?.value || 0,
      events7: events7?.value || 0, views7: views7?.value || 0, saves7: saves7?.value || 0,
      storyArcs7: storyArcs7?.value || 0, shareStarts7: shareStarts, shares7: completedShares,
      shareConversion: shareStarts ? Math.round(completedShares / shareStarts * 1000) / 10 : 0,
      sources7: sources7?.value || 0, refresh7: refresh7?.value || 0, returning7: returning?.value || 0,
      d1Retention: d1Retention?.value || 0, d7Retention: d7Retention?.value || 0, sessionDepth: depth?.value || 0,
    },
    topics: topics.results, feedback: feedback.results, platforms: platforms.results, recent: recent.results, users: userRows.results,
  });
}
