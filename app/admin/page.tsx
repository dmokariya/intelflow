"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { AppConfig } from "../../lib/app-config-shared";

type UserRow = { id: string; name: string; email: string; photo: string; created_at: number; last_seen_at: number; action_count: number; stories_viewed: number };
type ActionRow = { event_name: string; topic: string | null; occurred_at: number; user_name: string | null; user_email: string | null };
type Data = { kpis: Record<string, number>; topics: Array<{ topic: string; value: number }>; feedback: Array<{ reason: string; value: number }>; platforms: Array<{ platform: string; value: number }>; recent: ActionRow[]; users: UserRow[] };
const labels: Record<string, string> = { users: "Registered users", newUsers7: "New users · 7d", signIns7: "Sign-ins · 7d", dau: "Daily active", wau: "Weekly active", mau: "Monthly active", events7: "Actions · 7d", views7: "Stories viewed · 7d", saves7: "Saves · 7d", storyArcs7: "StoryArc opens · 7d", shareStarts7: "Send clicks · 7d", shares7: "Completed shares · 7d", shareConversion: "Share conversion %", sources7: "Source opens · 7d", refresh7: "Refreshes · 7d", returning7: "Returning users · 7d", d1Retention: "Day-1 retention %", d7Retention: "Day-7 retention %", sessionDepth: "Actions / session" };
const feedbackLabels: Record<string,string> = { useful_story: "Found something useful", caught_up: "Caught up", repetitive: "Too repetitive", not_relevant: "Not relevant" };

export default function AdminDashboard() {
  const [data, setData] = useState<Data | null>(null), [error, setError] = useState(""), [query, setQuery] = useState(""), [selectedEmail, setSelectedEmail] = useState("");
  const [config, setConfig] = useState<AppConfig | null>(null), [configStatus, setConfigStatus] = useState(""), [savingConfig, setSavingConfig] = useState(false);
  useEffect(() => { fetch("/api/admin/metrics", { cache: "no-store" }).then(async (response) => { if (!response.ok) throw new Error(((await response.json()) as { error?: string }).error || "Unavailable"); return response.json() as Promise<Data>; }).then(setData).catch((reason) => setError(reason.message)); }, []);
  useEffect(() => { fetch("/api/admin/config", { cache: "no-store" }).then(async (response) => response.ok ? response.json() as Promise<{ config: AppConfig }> : null).then((result) => { if (result) setConfig(result.config); }).catch(() => undefined); }, []);
  async function saveConfig() {
    if (!config) return;
    setSavingConfig(true); setConfigStatus("");
    try {
      const response = await fetch("/api/admin/config", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ config }) });
      const result = await response.json() as { config?: AppConfig; error?: string };
      if (!response.ok || !result.config) throw new Error(result.error || "Could not save config.");
      setConfig(result.config); setConfigStatus("Saved — live app updates within a few seconds (reopen/resume the app).");
    } catch (reason) { setConfigStatus(reason instanceof Error ? reason.message : "Could not save config."); }
    finally { setSavingConfig(false); }
  }
  const filteredUsers = useMemo(() => (data?.users || []).filter((user) => `${user.name} ${user.email}`.toLowerCase().includes(query.toLowerCase())), [data, query]);
  const filteredActions = useMemo(() => (data?.recent || []).filter((action) => !selectedEmail || action.user_email === selectedEmail), [data, selectedEmail]);
  if (error) return <main className="analytics-shell"><Link href="/">← IntelFlow</Link><h1>Audience dashboard</h1><p>{error}</p></main>;
  if (!data) return <main className="analytics-shell"><p>Loading audience metrics…</p></main>;
  return <main className="analytics-shell"><Link href="/">← IntelFlow</Link><span>PRIVATE · ADMIN</span><h1>Audience dashboard</h1><p>Product health, reading depth and registered-user activity. Phone numbers and demographic profiles are not collected.</p>
    <section className="analytics-kpis">{Object.entries(data.kpis).map(([key, value]) => <article key={key}><span>{labels[key] || key}</span><strong>{value}</strong></article>)}</section>
    {config && <section className="admin-config">
      <header><div><span>REMOTE CONFIG</span><h2>Live app settings</h2></div><button type="button" className="admin-save" onClick={() => void saveConfig()} disabled={savingConfig}>{savingConfig ? "Saving…" : "Save live config"}</button></header>
      <p className="admin-note">Changes apply to the web app and installed Android TWA on next open or resume — no new APK or store release needed. Contact info here updates the live Contact us page.</p>
      {configStatus && <p className="admin-status">{configStatus}</p>}
      <div className="admin-config-grid">
        <fieldset><legend>Announcement banner</legend>
          <label className="admin-check"><input type="checkbox" checked={config.announcement.enabled} onChange={(event) => setConfig({ ...config, announcement: { ...config.announcement, enabled: event.target.checked } })} /> Show banner</label>
          <label>Banner text<input value={config.announcement.text} onChange={(event) => setConfig({ ...config, announcement: { ...config.announcement, text: event.target.value } })} placeholder="Short notice shown at top of the app" /></label>
          <label>Link label<input value={config.announcement.label} onChange={(event) => setConfig({ ...config, announcement: { ...config.announcement, label: event.target.value } })} placeholder="Read more" /></label>
          <label>Link URL<input value={config.announcement.href} onChange={(event) => setConfig({ ...config, announcement: { ...config.announcement, href: event.target.value } })} placeholder="https://intelflow.in/... or /daily" /></label>
        </fieldset>
        <fieldset><legend>Contact us details</legend>
          <label>Email<input type="email" value={config.contact.email} onChange={(event) => setConfig({ ...config, contact: { ...config.contact, email: event.target.value } })} /></label>
          <label>Phone (optional)<input value={config.contact.phone} onChange={(event) => setConfig({ ...config, contact: { ...config.contact, phone: event.target.value } })} placeholder="+91 ..." /></label>
          <label>Website<input value={config.contact.website} onChange={(event) => setConfig({ ...config, contact: { ...config.contact, website: event.target.value } })} /></label>
          <label>Response note<input value={config.contact.responseTime} onChange={(event) => setConfig({ ...config, contact: { ...config.contact, responseTime: event.target.value } })} /></label>
        </fieldset>
        <fieldset><legend>Feature switches</legend>
          {([["ask", "Ask IntelFlow"], ["listen", "Listen read-aloud"], ["shareCards", "Share image cards"], ["biteMode", "Bite mode"], ["notifications", "Device notifications control"]] as const).map(([key, label]) => <label className="admin-check" key={key}><input type="checkbox" checked={config.features[key]} onChange={(event) => setConfig({ ...config, features: { ...config.features, [key]: event.target.checked } })} /> {label}</label>)}
        </fieldset>
      </div>
      <footer><button type="button" className="admin-save" onClick={() => void saveConfig()} disabled={savingConfig}>{savingConfig ? "Saving…" : "Save live config"}</button></footer>
    </section>}
    <section className="analytics-grid analytics-signal-grid"><article><h2>Topic affinity</h2>{data.topics.length ? data.topics.map((item) => <div className="metric-row" key={item.topic}><span>{item.topic}</span><strong>{item.value}</strong></div>) : <p>No topic activity yet.</p>}</article><article><h2>Why people stopped</h2>{data.feedback.length ? data.feedback.map((item) => <div className="metric-row" key={item.reason}><span>{feedbackLabels[item.reason] || item.reason}</span><strong>{item.value}</strong></div>) : <p>No feedback yet.</p>}</article><article><h2>Platform mix</h2>{data.platforms.length ? data.platforms.map((item) => <div className="metric-row" key={item.platform}><span>{item.platform}</span><strong>{item.value}</strong></div>) : <p>No activity yet.</p>}</article><article className="analytics-recent"><h2>Recent actions</h2>{selectedEmail && <button className="analytics-clear" onClick={() => setSelectedEmail("")}>Showing {selectedEmail} · clear</button>}{filteredActions.slice(0, 25).map((item, index) => <div className="metric-row metric-action" key={`${item.occurred_at}-${index}`}><span><b>{item.user_name || item.user_email || "Guest"}</b>{item.event_name.replaceAll("_", " ")}{item.topic ? ` · ${item.topic}` : ""}</span><time>{new Date(item.occurred_at).toLocaleString("en-IN")}</time></div>)}</article></section>
    <section className="analytics-users"><header><div><span>REGISTERED USERS</span><h2>User activity</h2></div><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name or email" aria-label="Search users" /></header><div className="analytics-table-wrap"><table><thead><tr><th>User</th><th>Joined</th><th>Last seen</th><th>Actions</th><th>Stories</th></tr></thead><tbody>{filteredUsers.map((user) => <tr key={user.id} onClick={() => setSelectedEmail(user.email)}><td><div className="analytics-person">{user.photo ? <img src={user.photo} alt="" /> : <i>{user.name.slice(0, 1) || "?"}</i>}<span><b>{user.name || "Unnamed"}</b><small>{user.email}</small></span></div></td><td>{new Date(user.created_at).toLocaleDateString("en-IN")}</td><td>{new Date(user.last_seen_at).toLocaleString("en-IN")}</td><td>{user.action_count}</td><td>{user.stories_viewed}</td></tr>)}</tbody></table></div>{!filteredUsers.length && <p>No matching registered users.</p>}</section>
  </main>;
}
