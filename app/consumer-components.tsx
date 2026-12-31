"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Headphones,
  ListOrdered,
  LogOut,
  Moon,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Rss,
  Search,
  Share2,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Sun,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { answerFromStory, suggestedQuestions, type AskAnswer } from "../lib/ask-intelflow";
import { createRecapImage, createShareImage } from "../lib/share-card";
import { CategoryGlyph, SpotArt } from "./brand-art";
import { disablePush, enablePush, getPushStatus, syncPushPrefs, type PushPrefs, type PushStatus } from "../lib/push-client";
import {
  SHARE_THEMES,
  categoryColor,
  interests,
  productEvent,
  publisherShortName,
  publishedLabel,
  readingTime,
  resizePhoto,
  storage,
  storyCategoryLabel,
  type AppPage,
  type FeedMood,
  type FeedPreferences,
  type PersonalProfile,
  type SourceHealth,
  type Story,
  type StoryPreference,
} from "../lib/consumer-types";

function trapDialogFocus(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== "Tab") return;
  const container = event.currentTarget;
  const focusable = Array.from(container.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter((item) => item.offsetParent !== null);
  if (!focusable.length) { event.preventDefault(); return; }
  const first = focusable[0]; const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
}

function useModalBack(onClose: () => void) {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  useEffect(() => {
    const token = `modal-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const currentState = window.history.state && typeof window.history.state === "object" ? window.history.state : {};
    window.history.pushState({ ...currentState, intelflowModal: token }, "");
    const onPop = () => { if (window.history.state?.intelflowModal !== token) closeRef.current(); };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      if (window.history.state?.intelflowModal === token) window.history.back();
    };
  }, []);
  return () => {
    if (window.history.state?.intelflowModal) window.history.back();
    else closeRef.current();
  };
}

function useDialogFocus() {
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    ref.current?.focus({ preventScroll: true });
    return () => previous?.focus?.({ preventScroll: true });
  }, []);
  return ref;
}

function FeedSkeleton() {
  return <div className="consumer-feed" aria-label="Loading live stories">
    {[0, 1, 2, 3, 4].map((item) => <div key={item} className={`skeleton-card ${item === 0 ? "featured" : ""}`}>
      <div className="skeleton-media shimmer" />
      <div className="skeleton-body"><span className="shimmer" /><span className="shimmer" /><span className="shimmer short" /><span className="shimmer" /><span className="shimmer short" /></div>
    </div>)}
  </div>;
}

function topicSpot(topic: string) {
  const value = topic.toLowerCase();
  if (/market|econom|business|finance|startup/.test(value)) return "markets";
  if (/regulat|policy|india|world|us/.test(value)) return "policy";
  if (/tech|ai|science|health/.test(value)) return "tech";
  if (/entertainment|culture|sport|cricket/.test(value)) return "culture";
  return "world";
}

export function ConsumerHub({ page, stories, savedStories, bookmarks, interests: selectedInterests, activeTopic, refreshing, lastUpdated, feedState, feedError, activeSources, contributingSources, feedMood, profile, appearance, density, onOpenProfile, onSaveProfile, onChangeAppearance, onChangeDensity, onUpdateTopicWeight, readTodayCount, readingStreakCount, onShareRecap, onRefresh, onNavigate, onChooseTopic, onToggleBookmark, onShare, onOpenStory, onMoodChange, onStoryPreference, onUpdateInterests, sourceHealth, feedPreferences, onToggleSource }: {
  page: AppPage;
  stories: Story[];
  savedStories: Story[];
  bookmarks: number[];
  interests: string[];
  activeTopic: string;
  refreshing: boolean;
  lastUpdated: string;
  feedState: "loading" | "live" | "error";
  feedError: string;
  activeSources: number;
  contributingSources: number;
  onRefresh: () => void;
  onNavigate: (page: AppPage) => void;
  onChooseTopic: (topic: string) => void;
  onToggleBookmark: (id: number) => void;
  onShare: (story: Story) => Promise<void>;
  onOpenStory: (story: Story, callback: () => void) => void;
  feedMood: FeedMood;
  onMoodChange: (mood: FeedMood) => void;
  onStoryPreference: (story: Story, preference: StoryPreference | "hide-source") => void;
  onUpdateInterests: (interests: string[]) => void;
  sourceHealth: SourceHealth[];
  feedPreferences: FeedPreferences;
  onToggleSource: (source: string) => void;
  profile: PersonalProfile;
  appearance: "light" | "dark";
  density: "comfortable" | "compact";
  onOpenProfile: () => void;
  onSaveProfile: (profile: PersonalProfile) => void;
  onChangeAppearance: (value: "light" | "dark") => void;
  onChangeDensity: (value: "comfortable" | "compact") => void;
  onUpdateTopicWeight: (tag: string, value: number) => void;
  readTodayCount: number;
  readingStreakCount: number;
  onShareRecap: (stories: Story[]) => Promise<void>;
}) {
  const [storyArc, setStoryArc] = useState<Story | null>(null);
  const [interestsOpen, setInterestsOpen] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(() => storage.get("intelflow:stop-feedback", false));
  const [searchQuery, setSearchQuery] = useState("");
  const [searchState, setSearchState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [searchResults, setSearchResults] = useState<Story[]>([]);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<number | null>(null);
  const [shareTarget, setShareTarget] = useState<Story | null>(null);
  const [storyArcAsk, setStoryArcAsk] = useState(false);
  const [savedQuery, setSavedQuery] = useState("");
  const [notificationPrefs, setNotificationPrefs] = useState<{ breaking: boolean; topics: boolean; daily: boolean; start: string; end: string; streak: boolean; dailyTime: string }>(() => ({ breaking: true, topics: true, daily: true, start: "22:00", end: "07:00", streak: false, dailyTime: "07:30", ...storage.get("intelflow:notification-prefs", {}) }));
  const [pushState, setPushState] = useState<PushStatus>("loading");
  const [biteOpen, setBiteOpen] = useState(false);
  const [recapOpen, setRecapOpen] = useState(false);
  const [audioState, setAudioState] = useState<{ title: string; index: number; total: number; playing: boolean } | null>(null);
  const [crashReportsEnabled, setCrashReportsEnabled] = useState(() => storage.get<boolean>("intelflow:crash-reports", true) !== false);
  const audioQueueRef = useRef<Story[]>([]);
  const audioIndexRef = useRef(0);
  const audioStopRef = useRef(false);
  const audioSupported = typeof window !== "undefined" && "speechSynthesis" in window;
  const currentStories = page === "saved" ? savedStories : stories;
  const visibleSavedStories = page === "saved" && savedQuery.trim()
    ? currentStories.filter((story) => `${story.title} ${story.summary} ${story.source} ${(story.tags || []).join(" ")}`.toLowerCase().includes(savedQuery.trim().toLowerCase()))
    : currentStories;
  const topicGroups = selectedInterests.map((topic) => ({ topic, stories: stories.filter((story) => story.tags.includes(topic)).slice(0, 3) })).filter((group) => group.stories.length);
  const sourceNames = Array.from(new Set([...stories.map((story) => story.source), ...sourceHealth.map((item) => item.name)])).sort();
  const openStoryArc = (story: Story, ask = false) => onOpenStory(story, () => { productEvent("storyarc_opened", { storyId: story.id, topic: story.tags[0] }); setStoryArcAsk(ask); setStoryArc(story); });
  const submitFeedback = (reason: string) => { productEvent("scroll_feedback", { properties: { reason } }); storage.set("intelflow:stop-feedback", true); setFeedbackSent(true); };
  const openShareSheet = (story: Story) => {
    if (!profile.name.trim()) { onOpenProfile(); showToast("Add your name to create a share card"); return; }
    productEvent("share_preview_opened", { storyId: story.id, topic: story.tags[0] });
    setShareTarget(story);
  };
  const toPushPrefs = (prefs: typeof notificationPrefs): PushPrefs => ({ daily: prefs.daily, topics: prefs.topics, breaking: prefs.breaking, streak: prefs.streak, dailyTime: prefs.dailyTime, quietStart: prefs.start, quietEnd: prefs.end });
  const updateNotificationPrefs = (patch: Partial<typeof notificationPrefs>) => {
    setNotificationPrefs((current) => {
      const next = { ...current, ...patch };
      storage.set("intelflow:notification-prefs", next);
      if (pushState === "enabled") void syncPushPrefs(toPushPrefs(next));
      return next;
    });
  };
  const turnOnPush = async () => {
    setPushState("loading");
    const next = await enablePush(toPushPrefs(notificationPrefs));
    setPushState(next);
    if (next === "enabled") productEvent("notification_enabled");
    showToast(next === "enabled" ? "Daily briefing notifications enabled" : next === "blocked" ? "Notifications blocked in browser settings" : next === "unconfigured" ? "Push keys are not configured on the server yet" : next === "unsupported" ? "Notifications are not supported here" : "Notifications were not enabled");
  };
  const turnOffPush = async () => {
    await disablePush();
    setPushState("off");
    productEvent("notification_disabled");
    showToast("Notifications turned off on this device");
  };
  useEffect(() => { void getPushStatus().then(setPushState); }, []);
  const stopAudio = () => {
    audioStopRef.current = true;
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setAudioState(null);
  };
  const speakAt = (queue: Story[], index: number) => {
    if (!audioSupported || !queue[index]) return;
    window.speechSynthesis.cancel();
    audioQueueRef.current = queue; audioIndexRef.current = index; audioStopRef.current = false;
    const story = queue[index];
    const utterance = new SpeechSynthesisUtterance(`${story.title}. From ${story.source}. ${story.summary}`);
    utterance.lang = "en-IN"; utterance.rate = 1;
    utterance.onend = () => {
      if (audioStopRef.current) return;
      const next = index + 1;
      if (next < queue.length) speakAt(queue, next); else { setAudioState(null); audioQueueRef.current = []; }
    };
    utterance.onerror = () => { if (!audioStopRef.current) setAudioState({ title: story.title, index, total: queue.length, playing: false }); };
    setAudioState({ title: story.title, index, total: queue.length, playing: true });
    window.speechSynthesis.speak(utterance);
  };
  const startListening = (queue: Story[], startIndex = 0) => {
    if (!audioSupported) { showToast("Read aloud isn’t supported in this browser"); return; }
    speakAt(queue, startIndex);
  };
  const toggleAudio = () => {
    if (!audioState || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (audioState.playing) { window.speechSynthesis.pause(); setAudioState({ ...audioState, playing: false }); }
    else { window.speechSynthesis.resume(); setAudioState({ ...audioState, playing: true }); }
  };
  const nextAudio = () => { const queue = audioQueueRef.current; if (queue.length && audioIndexRef.current < queue.length - 1) speakAt(queue, audioIndexRef.current + 1); };
  const prevAudio = () => { const queue = audioQueueRef.current; if (queue.length && audioIndexRef.current > 0) speakAt(queue, audioIndexRef.current - 1); };
  useEffect(() => () => { if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel(); }, []);
  const showToast = (message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 1900);
  };
  useEffect(() => () => { if (toastTimer.current) window.clearTimeout(toastTimer.current); }, []);

  useEffect(() => {
    const query = searchQuery.trim();
    if (query.length < 2) { setSearchState("idle"); setSearchResults([]); return; }
    setSearchState("loading");
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: controller.signal })
        .then((response) => response.ok ? response.json() as Promise<{ stories?: Story[] }> : Promise.reject(new Error("Search unavailable")))
        .then((data) => {
          setSearchResults((data.stories || []).map((story) => ({ ...story, age: story.age || (story.publishedAt ? publishedLabel(story.publishedAt) : "Archive") })));
          setSearchState("ready");
        })
        .catch((error: unknown) => { if (!(error instanceof DOMException && error.name === "AbortError")) setSearchState("error"); });
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [searchQuery]);

  const saveWithToast = (story: Story) => {
    const wasSaved = bookmarks.includes(story.id);
    onToggleBookmark(story.id);
    showToast(wasSaved ? "Removed from library" : "Saved to library");
  };

  const overlays = <>{storyArc && <StoryArc story={storyArc} stories={currentStories} initialAsk={storyArcAsk} followedTopics={selectedInterests} onToggleTopic={(topic) => { const next = selectedInterests.includes(topic) ? selectedInterests.filter((item) => item !== topic) : [...selectedInterests, topic]; onUpdateInterests(next); productEvent("topic_followed", { topic }); showToast(selectedInterests.includes(topic) ? `Unfollowed ${topic}` : `Following ${topic}`); }} onSelect={(next) => onOpenStory(next, () => { productEvent("storyarc_opened", { storyId: next.id, topic: next.tags[0] }); setStoryArcAsk(false); setStoryArc(next); })} onClose={() => setStoryArc(null)} onShare={(next) => openShareSheet(next)} onListen={(next) => startListening([next], 0)} />}
    {interestsOpen && <InterestEditor selected={selectedInterests} onClose={() => setInterestsOpen(false)} onSave={(next) => { onUpdateInterests(next); setInterestsOpen(false); }} />}
    {shareTarget && <ShareSheet story={shareTarget} profile={profile} onClose={() => setShareTarget(null)} onSaveProfile={onSaveProfile} onShare={onShare} />}
    {recapOpen && <ShareSheet story={stories[0]} recapStories={stories} profile={profile} onClose={() => setRecapOpen(false)} onSaveProfile={onSaveProfile} onShare={onShare} onShareRecap={onShareRecap} />}
    {biteOpen && <BiteMode stories={currentStories} savedIds={bookmarks} onClose={() => setBiteOpen(false)} onSave={(story) => { saveWithToast(story); }} onShare={(story) => { setBiteOpen(false); openShareSheet(story); }} onOpenStory={(story) => { setBiteOpen(false); openStoryArc(story); }} />}
    {audioState && <div className="audio-bar" role="region" aria-label="Read aloud player">
      <button className="audio-toggle" onClick={toggleAudio} aria-label={audioState.playing ? "Pause reading" : "Resume reading"}>{audioState.playing ? <Pause size={17} /> : <Play size={17} />}</button>
      <div className="audio-meta"><span>READ ALOUD · DEVICE VOICE</span><strong>{audioState.title}</strong></div>
      <span className={`audio-wave ${audioState.playing ? "playing" : ""}`} aria-hidden="true"><i /><i /><i /><i /><i /></span>
      <small>{audioState.index + 1}/{audioState.total}</small>
      <button onClick={prevAudio} aria-label="Previous story"><SkipBack size={15} /></button>
      <button onClick={nextAudio} aria-label="Next story"><SkipForward size={15} /></button>
      <button onClick={stopAudio} aria-label="Stop reading"><X size={16} /></button>
    </div>}
    <div className={`if-toast ${toast ? "show" : ""}`} role="status" aria-live="polite">{toast}</div>
  </>;

  if (page === "personalize") return <section className="consumer-surface personalize-surface if-enter">
    <header className="consumer-heading"><div><span className="eyebrow-pill"><SlidersHorizontal size={13} /> PERSONALIZE</span><h1>Make it yours.</h1><p>Your profile, display, feed weights, sources and notification window in one place.</p></div><SpotArt name="share" className="heading-spot" /></header>
    <div className="personalize-grid">
      <section className="personalize-card profile-card">
        <div className="profile-card-head">
          <div className="profile-avatar">{profile.photo ? <img src={profile.photo} alt="" referrerPolicy="no-referrer" /> : <span>{profile.name?.trim().charAt(0).toUpperCase() || <UserRound size={20} />}</span>}</div>
          <div><span className="eyebrow-plain">YOUR PROFILE</span><h2>{profile.name?.trim() || "Guest reader"}</h2><p>{profile.title?.trim() || (profile.googleSub ? profile.email || "Signed in" : "Browsing without an account")}</p></div>
        </div>
        <div className="profile-stats"><div><strong>{readingStreakCount}</strong><span>day streak</span></div><div><strong>{readTodayCount}</strong><span>read today</span></div><div><strong>{bookmarks.length}</strong><span>saved</span></div></div>
        <button type="button" className="settings-action" onClick={onOpenProfile}><UserRound size={15} /> Edit profile & share card identity</button>
      </section>
      <section className="personalize-card">
        <span className="eyebrow-plain">DISPLAY & FEEL</span>
        <h2>Reading comfort.</h2>
        <div className="setting-row"><span>Appearance</span><div className="segmented"><button type="button" className={appearance === "light" ? "active" : ""} onClick={() => onChangeAppearance("light")}><Sun size={14} /> Light</button><button type="button" className={appearance === "dark" ? "active" : ""} onClick={() => onChangeAppearance("dark")}><Moon size={14} /> Dark</button></div></div>
        <div className="setting-row"><span>Card density</span><div className="segmented"><button type="button" className={density === "comfortable" ? "active" : ""} onClick={() => onChangeDensity("comfortable")}>Comfortable</button><button type="button" className={density === "compact" ? "active" : ""} onClick={() => onChangeDensity("compact")}>Compact</button></div></div>
      </section>
      <section className="personalize-card">
        <span className="eyebrow-plain">SHARE CARD THEME</span>
        <h2>Your share image.</h2>
        <p className="settings-note">Used whenever you share a story image. The 1080×1350 card keeps your name in the faded bottom band.</p>
        <div className="theme-grid">{SHARE_THEMES.map((theme) => <button key={theme.id} type="button" className={(profile.shareTheme || "midnight") === theme.id ? "selected" : ""} onClick={() => onSaveProfile({ ...profile, shareTheme: theme.id })} aria-pressed={(profile.shareTheme || "midnight") === theme.id}><i style={{ background: theme.swatch }} /><span><strong>{theme.label}</strong><small>{theme.blurb}</small></span>{((profile.shareTheme || "midnight") === theme.id) && <Check size={14} />}</button>)}</div>
      </section>
      <section className="personalize-card">
        <div className="settings-head"><div><span className="eyebrow-plain">FEED WEIGHTS</span><h2>Fine-tune your topics.</h2></div><button type="button" className="text-action" onClick={() => selectedInterests.forEach((tag) => onUpdateTopicWeight(tag, 0))}>Reset</button></div>
        <p className="settings-note">Slide a topic down for less, up for more. Your feed adapts immediately and learns from saves and More/Less feedback.</p>
        <div className="weight-list">{selectedInterests.map((tag) => { const value = feedPreferences.tags[tag] || 0; return <label key={tag} className="weight-row"><span>{tag}</span><input type="range" min={-6} max={6} step={1} value={value} onChange={(event) => onUpdateTopicWeight(tag, Number(event.target.value))} aria-label={`${tag} weight`} /><em>{value > 0 ? `+${value}` : value}</em></label>; })}</div>
      </section>
      <section className="personalize-card">
        <span className="eyebrow-plain">SOURCES</span>
        <h2>Publishers you follow.</h2>
        <p className="settings-note">{sourceHealth.length || 40} verified sources · {Object.keys(feedPreferences.sources).length} muted. Open Explore to follow or mute any publisher.</p>
        <button type="button" className="settings-action" onClick={() => onNavigate("explore")}><Rss size={15} /> Manage sources in Explore</button>
      </section>
      <section className="personalize-card">
        <span className="eyebrow-plain">USAGE & NOTIFICATIONS</span>
        <h2>Daily briefing alerts.</h2>
        <div className="toggle-list">
          <label className="toggle-row"><span><strong>Daily briefing</strong><small>One morning reminder for Daily 7</small></span><input type="checkbox" checked={notificationPrefs.daily} onChange={(event) => updateNotificationPrefs({ daily: event.target.checked })} /></label>
          <label className="toggle-row"><span><strong>Breaking & regulator updates</strong><small>Official circulars and major market moves</small></span><input type="checkbox" checked={notificationPrefs.breaking} onChange={(event) => updateNotificationPrefs({ breaking: event.target.checked })} /></label>
          <label className="toggle-row"><span><strong>Your topics</strong><small>Stories matching your interests</small></span><input type="checkbox" checked={notificationPrefs.topics} onChange={(event) => updateNotificationPrefs({ topics: event.target.checked })} /></label>
          <label className="toggle-row"><span><strong>Streak reminders</strong><small>Opt-in nudge to finish Daily 7</small></span><input type="checkbox" checked={notificationPrefs.streak} onChange={(event) => updateNotificationPrefs({ streak: event.target.checked })} /></label>
          <label className="toggle-row"><span><strong>Anonymous crash reports</strong><small>Helps fix errors. No query strings or personal data.</small></span><input type="checkbox" checked={crashReportsEnabled} onChange={(event) => { const next = event.target.checked; setCrashReportsEnabled(next); storage.set("intelflow:crash-reports", next); }} /></label>
        </div>
        <div className="push-control">
          <div><strong>Device notifications</strong><small>{pushState === "enabled" ? "Daily 7 reminder is active at your chosen time." : pushState === "blocked" ? "Notifications are blocked in browser settings." : pushState === "unconfigured" ? "Push keys are not configured on the server yet." : pushState === "unsupported" ? "Push is not supported in this browser." : "Enable Daily 7 reminders on this device."}</small></div>
          {pushState === "enabled" ? <button type="button" className="push-button" onClick={() => void turnOffPush()}>Disable</button> : <button type="button" className="push-button" onClick={() => void turnOnPush()} disabled={pushState === "loading" || pushState === "unsupported" || pushState === "blocked" || pushState === "unconfigured"}>{pushState === "loading" ? "Checking…" : "Enable"}</button>}
        </div>
        <div className="quiet-hours"><label>Daily briefing time<input type="time" value={notificationPrefs.dailyTime} onChange={(event) => updateNotificationPrefs({ dailyTime: event.target.value })} /></label><label>Quiet starts<input type="time" value={notificationPrefs.start} onChange={(event) => updateNotificationPrefs({ start: event.target.value })} /></label><label>Quiet ends<input type="time" value={notificationPrefs.end} onChange={(event) => updateNotificationPrefs({ end: event.target.value })} /></label></div>
        <p className="settings-note">Preferences are saved on this device and synced when device notifications are enabled. Push delivery requires the VAPID secrets and cron trigger documented in `docs/observability-and-crash-reporting.md`; notifications also work inside the Android TWA.</p>
      </section>
      <section className="personalize-card legal-card">
        <span className="eyebrow-plain">LEGAL & PRIVACY</span>
        <h2>Know what you agree to.</h2>
        <p className="settings-note">Plain-language policies for IntelFlow web and Android, effective 30 December 2026.</p>
        <div className="legal-card-links"><Link href="/privacy">Privacy policy</Link><Link href="/terms">Terms of use</Link><Link href="/disclosure">News &amp; summary disclosure</Link><Link href="/cookies">Cookie &amp; local storage</Link><Link href="/delete-account">Delete account</Link><Link href="/contact">Contact us</Link></div>
      </section>
    </div>
    <footer className="feed-footer-byline"><span>By <a href="https://www.mokariya.com">Dinesh Mokariya</a></span><span>·</span><Link href="/disclosure">How IntelFlow works</Link><span>·</span><Link href="/contact">Contact us</Link></footer>
    {overlays}
  </section>;

  if (page === "headlines") {
    const topStories = stories.slice(0, 20);
    const loadingHeadlines = feedState === "loading" && !topStories.length;
    return <section className="consumer-surface headlines-surface if-enter">
      <header className="consumer-heading"><div><span className="eyebrow-pill"><ListOrdered size={13} /> HEADLINES</span><h1>{profile.name?.trim() ? `${profile.name.trim().split(/\s+/)[0]}’s Top 20` : "Today’s Top 20"}.</h1><p>What happened today, ranked by importance and coverage — every item keeps its publisher and link.</p></div><div className="heading-side"><SpotArt name="briefing" className="heading-spot" />{topStories.length > 0 && <button className="listen-button" onClick={() => startListening(topStories)}><Headphones size={15} /> Listen</button>}{topStories.length >= 3 && <button className="listen-button share-action" onClick={() => setRecapOpen(true)}><Share2 size={15} /> Share Top 3</button>}</div></header>
      {loadingHeadlines ? <FeedSkeleton /> : !topStories.length ? <div className="consumer-empty"><div className="empty-spot"><SpotArt name="briefing" /></div><h2>{feedState === "error" ? "The live feed is unavailable." : "No headlines yet."}</h2><p>{feedError || "Refresh the briefing to pull today’s top stories."}</p><button onClick={onRefresh}>Retry</button></div> : <>
        <div className="consumer-feed headlines-lead">{topStories.slice(0, 3).map((story, index) => <ConsumerStory key={story.id} story={story} index={index} saved={bookmarks.includes(story.id)} onSave={() => saveWithToast(story)} onOpen={() => openStoryArc(story)} onAsk={() => openStoryArc(story, true)} onShare={() => openShareSheet(story)} onPreference={(preference) => onStoryPreference(story, preference)} />)}</div>
        <ol className="headline-list">{topStories.slice(3).map((story, index) => <li key={story.id} style={{ "--cat": categoryColor(story) } as CSSProperties}>
          <span className="headline-rank">{String(index + 4).padStart(2, "0")}</span>
          <button className="headline-thumb" onClick={() => openStoryArc(story)} aria-label={`Open ${story.title}`}><img src={story.image} alt="" loading="lazy" onError={(event) => { if (!event.currentTarget.src.endsWith("story-placeholder.svg")) event.currentTarget.src = "/brand/story-placeholder.svg"; }} /></button>
          <div className="headline-copy"><small><CategoryGlyph category={story.category} size={12} />{storyCategoryLabel(story)} · {story.source} · {story.age}</small><button className="headline-title" onClick={() => openStoryArc(story)}>{story.title}</button>{story.coverage > 1 && <em>Covered by {story.coverage} reports</em>}</div>
          <button className={`headline-save ${bookmarks.includes(story.id) ? "saved" : ""}`} onClick={() => saveWithToast(story)} aria-label={bookmarks.includes(story.id) ? "Remove saved story" : "Save story"}>{bookmarks.includes(story.id) ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}</button>
        </li>)}</ol>
        {(() => { const lighter = topStories.slice(3).find((story) => (story.sourceRole === "light" || ["culture", "sports", "science", "health"].includes(story.category || "")) && /win|wins|launch|record|first|milestone|celebrat|recover|growth|approve|rescue|discover|victory|champion|festival|study/i.test(`${story.title} ${story.summary}`)) || topStories.slice(3).find((story) => story.sourceRole === "light"); if (!lighter) return null; return <section className="lighter-read" style={{ "--cat": categoryColor(lighter) } as CSSProperties}><div><span className="eyebrow-plain">A LIGHTER READ</span><h3>{lighter.title}</h3><p>{lighter.summary}</p><small>{lighter.source} · {lighter.age} · {storyCategoryLabel(lighter)}</small></div><button onClick={() => openStoryArc(lighter)}>Read <ArrowUpRight size={15} /></button></section>; })()}
      </>}
      <footer className="feed-footer-byline"><span>By <a href="https://www.mokariya.com">Dinesh Mokariya</a></span><span>·</span><Link href="/disclosure">How IntelFlow works</Link><span>·</span><Link href="/contact">Contact us</Link></footer>
      {overlays}
    </section>;
  }

  if (page === "explore") return <section className="consumer-surface explore-surface if-enter">
    <header className="consumer-heading"><div><span className="eyebrow-pill"><Sparkles size={13} /> EXPLORE</span><h1>Follow your curiosity.</h1><p>Choose a lane, search today and the archive, or tune which publishers reach your feed.</p></div><SpotArt name="search" className="heading-spot" /></header>
    <div className="explore-search">
      <label className="search-box" htmlFor="intelflow-search"><Search size={18} aria-hidden="true" /><input id="intelflow-search" type="search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search today and archived briefings" autoComplete="off" /></label>
      {searchState === "loading" && <p className="search-note">Searching the archive…</p>}
      {searchState === "error" && <p className="search-note">Search is unavailable right now.</p>}
      {searchState === "ready" && (
        <div className="search-results" aria-live="polite">
          {searchResults.length ? searchResults.map((story) => <button key={`${story.sourceUrl}-${story.id}`} type="button" className="search-result" style={{ "--cat": categoryColor(story) } as CSSProperties} onClick={() => openStoryArc(story)}><span className="search-result-meta">{storyCategoryLabel(story)} · {story.source} · {story.age}</span><strong>{story.title}</strong></button>) : <p className="search-note">No archived stories match “{searchQuery}”.</p>}
        </div>
      )}
    </div>
    <div className="search-prompts"><span>TRY A TOPIC</span>{["RBI", "GST", "SEBI", "AI", "Gujarat"].map((prompt) => <button key={prompt} type="button" onClick={() => setSearchQuery(prompt)}>{prompt}</button>)}</div>
    <div className="topic-pills" aria-label="Topics you follow">{selectedInterests.map((topic) => <button key={topic} className={activeTopic === topic ? "active" : ""} onClick={() => onChooseTopic(topic)}>{topic}</button>)}</div>
    {!topicGroups.length && <div className="consumer-empty"><div className="empty-spot"><SpotArt name="briefing" /></div><h2>{feedState === "loading" ? "Checking live sources…" : "No topic stories yet."}</h2><p>Try another interest or open your main feed.</p><button onClick={() => onNavigate("feed")}>Open today’s briefing</button></div>}
    <div className="topic-hubs">{topicGroups.map(({ topic, stories: groupStories }) => <section key={topic} className="topic-hub"><div><span className="topic-hub-title"><SpotArt name={topicSpot(topic)} className="topic-hub-art" /><em>{topic}</em></span><button onClick={() => onChooseTopic(topic)}>Open <ArrowUpRight size={14} /></button></div>{groupStories.map((story) => <MiniStory key={story.id} story={story} saved={bookmarks.includes(story.id)} onSave={() => saveWithToast(story)} onOpen={() => openStoryArc(story)} />)}</section>)}</div>
    <section className="source-manager" aria-label="Sources">
      <div className="source-manager-head"><div><span className="eyebrow-plain">SOURCES</span><h2>Choose your publishers.</h2><p>Muted sources stay out of your feed; you can bring them back anytime.</p></div><small>{sourceNames.length} sources</small></div>
      <div className="source-chips">{sourceNames.map((name) => { const muted = feedPreferences.sources[name] === "hidden"; const health = sourceHealth.find((item) => item.name === name); return <button key={name} type="button" className={muted ? "muted" : ""} onClick={() => onToggleSource(name)} aria-pressed={!muted}><i className={`source-dot ${muted ? "off" : health && health.status !== "live" ? "limited" : "on"}`} /><strong>{name}</strong><span>{muted ? "Muted · tap to follow" : health && health.status !== "live" ? `Limited (${health.status})` : "Following"}</span></button>; })}</div>
    </section>
    <footer className="feed-footer-byline"><span>By <a href="https://www.mokariya.com">Dinesh Mokariya</a></span><span>·</span><Link href="/disclosure">How IntelFlow works</Link><span>·</span><Link href="/contact">Contact us</Link></footer>
    {overlays}
  </section>;

  const loadingFeed = feedState === "loading" && !currentStories.length && page !== "saved";
  const feedDate = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "short" }).format(new Date()).toUpperCase();
  return <section className="consumer-surface if-enter">
    {page === "feed" && <header className="feed-heading"><div><span className="eyebrow-pill"><i className="live-dot" /> {activeTopic === "For you" ? feedDate : activeTopic.toUpperCase()}</span><h1>Today’s briefing.</h1><p>{(contributingSources || activeSources) ? `${contributingSources || activeSources} publishers${lastUpdated ? ` · updated ${lastUpdated}` : ""}` : "Fresh stories, with the source attached."}</p></div><button className={`refresh-button ${refreshing ? "is-refreshing" : ""}`} onClick={onRefresh} disabled={refreshing} aria-label="Refresh stories"><RefreshCw size={18} /></button></header>}
    {page === "saved" && <header className="feed-heading"><div><span className="eyebrow-pill"><Bookmark size={13} /> YOUR LIBRARY</span><h1>Worth keeping.</h1><p>{currentStories.length ? `${currentStories.length} saved ${currentStories.length === 1 ? "story" : "stories"} · synced with your profile` : "Stories you save stay here, even after they leave the feed."}</p></div></header>}
    {page === "saved" && currentStories.length > 0 && <div className="library-search"><label className="search-box" htmlFor="library-search"><Search size={17} aria-hidden="true" /><input id="library-search" type="search" value={savedQuery} onChange={(event) => setSavedQuery(event.target.value)} placeholder="Search saved stories, publishers or topics" autoComplete="off" /></label></div>}
    {page === "feed" && <div className="feed-mode-row"><div className="feed-moods" aria-label="Choose feed mode">{([["for-you","For You"],["light","Light & Trending"],["surprise","Surprise Me"],["daily-seven","Daily 7"]] as Array<[FeedMood,string]>).map(([value,label]) => <button key={value} className={feedMood === value ? "active" : ""} onClick={() => { onMoodChange(value); productEvent("feed_mode_changed", { properties: { mode: value } }); }}>{label}</button>)}</div><button className="edit-interests" onClick={() => setInterestsOpen(true)}><SlidersHorizontal size={14} /> Edit interests</button><button className="bite-button" onClick={() => { setBiteOpen(true); productEvent("bite_mode_opened"); }}><Sparkles size={14} /> Bite mode</button></div>}
    {page === "feed" && feedMood === "daily-seven" && <div className="daily-seven-progress"><div><Sparkles size={16} /><strong>Your Daily 7</strong></div><span>{Math.min(readTodayCount, Math.max(currentStories.length, 7))} of {Math.max(currentStories.length, 7)} read today{readingStreakCount > 0 ? ` · ${readingStreakCount} day streak` : ""} · Five essential reads, one to broaden you, one light story.</span>{currentStories.length > 0 && <button className="listen-button" onClick={() => startListening(currentStories)}><Headphones size={14} /> Listen</button>}</div>}
    {loadingFeed ? <FeedSkeleton /> : !visibleSavedStories.length ? <div className="consumer-empty"><div className="empty-spot"><SpotArt name={page === "saved" ? "library" : feedState === "error" ? "offline" : "briefing"} /></div><h2>{feedState === "loading" ? "Checking live sources…" : feedState === "error" ? "The live feed is unavailable." : page === "saved" ? (savedQuery.trim() ? "No saved stories match that search." : "Nothing saved yet.") : "No stories match this view."}</h2><p>{feedState === "error" ? feedError || "The publishers did not respond. Try again in a moment." : page === "saved" ? (savedQuery.trim() ? "Try another keyword, or clear the search." : "Tap the bookmark on any story. It stays here even after it leaves the feed.") : "Choose another topic or refresh the briefing."}</p>{feedState === "error" ? <button onClick={onRefresh}>Retry</button> : page === "saved" && savedQuery.trim() ? <button onClick={() => setSavedQuery("")}>Clear search</button> : <button onClick={() => onNavigate("feed")}>Open today’s briefing</button>}</div> : <div className="consumer-feed">{visibleSavedStories.map((story, index) => <ConsumerStory key={story.id} story={story} index={index} saved={bookmarks.includes(story.id)} onSave={() => saveWithToast(story)} onOpen={() => openStoryArc(story)} onAsk={() => openStoryArc(story, true)} onShare={() => openShareSheet(story)} onPreference={(preference) => onStoryPreference(story, preference)} />)}</div>}
    {page === "feed" && feedMood === "daily-seven" && currentStories.length > 0 && <div className="daily-seven-finish"><span><Check size={18} /></span><strong>You’re caught up.</strong><p>Come back later for a fresh seven.</p></div>}
    {page !== "saved" && <button className="discover-more" onClick={() => onNavigate("explore")}><span><Sparkles size={16} /> Explore your topics</span><ArrowUpRight size={17} /></button>}
    {page === "feed" && !feedbackSent && <aside className="scroll-feedback"><div><span className="eyebrow-plain">ONE QUICK QUESTION</span><strong>What made you stop scrolling?</strong></div><div>{[["useful_story","Found something useful"],["caught_up","I’m caught up"],["repetitive","Too repetitive"],["not_relevant","Not relevant"]].map(([value,label]) => <button key={value} onClick={() => submitFeedback(value)}>{label}</button>)}</div></aside>}
    <footer className="feed-footer-byline"><span>By <a href="https://www.mokariya.com">Dinesh Mokariya</a></span><span>·</span><Link href="/disclosure">How IntelFlow works</Link><span>·</span><Link href="/contact">Contact us</Link></footer>
    {overlays}
  </section>;
}

function InterestEditor({ selected, onClose, onSave }: { selected: string[]; onClose: () => void; onSave: (interests: string[]) => void }) {
  const [draft, setDraft] = useState(selected);
  const dismiss = useModalBack(onClose);
  const dialogRef = useDialogFocus();
  const toggle = (tag: string) => setDraft((current) => current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]);
  useEffect(() => {
    const closeOnEscape = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape") dismiss(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [dismiss]);
  return <div className="story-arc-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) dismiss(); }}><aside ref={dialogRef} tabIndex={-1} onKeyDown={trapDialogFocus} className="interest-editor" role="dialog" aria-modal="true" aria-label="Edit your interests"><header><div><span className="eyebrow-plain">PERSONALISE YOUR FEED</span><h2>What are you curious about?</h2><p>Choose at least three. You can change these whenever you like.</p></div><button className="arc-close" onClick={dismiss} aria-label="Close interest editor"><X size={18} /></button></header><div className="interest-editor-grid">{interests.map(([tag,label,icon]) => <button key={tag} className={draft.includes(tag) ? "selected" : ""} onClick={() => toggle(tag)} aria-pressed={draft.includes(tag)}><span>{icon}</span><strong>{label}</strong><i>{draft.includes(tag) ? <Check size={14} /> : <Plus size={14} />}</i></button>)}</div><footer><span>{draft.length} selected</span><button disabled={draft.length < 3} onClick={() => onSave(draft)}>Save interests</button></footer></aside></div>;
}

function ConsumerStory({ story, index, saved, onSave, onOpen, onAsk, onShare, onPreference }: { story: Story; index: number; saved: boolean; onSave: () => void; onOpen: () => void; onAsk: () => void; onShare: () => void; onPreference: (preference: StoryPreference | "hide-source") => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const isFallback = story.summaryOrigin === "neutral-fallback";
  const publisher = publisherShortName(story.source);
  const openSource = () => productEvent("source_opened", { storyId: story.id, topic: story.tags[0] });
  return <article className={`consumer-story ${index === 0 ? "featured" : ""}`} style={{ "--cat": categoryColor(story) } as CSSProperties}>
    <button className="story-media" onClick={onOpen} aria-label={`Quick read: ${story.title}`}>
      <img src={story.image} alt={story.title} loading={index > 2 ? "lazy" : "eager"} onError={(event) => { if (!event.currentTarget.src.endsWith("story-placeholder.svg")) event.currentTarget.src = "/brand/story-placeholder.svg"; }} />
      <span className="story-media-tag"><CategoryGlyph category={story.category} size={13} />{storyCategoryLabel(story)}</span>
    </button>
    <div className="consumer-copy">
      <div className="consumer-meta">
        <span className="meta-source">{story.source}{story.sourceTier === 3 ? <b className="official-tag">OFFICIAL</b> : null}</span>
        <i className="meta-sep" />
        <span className="meta-time" title={story.publishedAt || undefined}><Clock size={12} /> {story.age}</span>
        <div className="story-controls">
          <button className={saved ? "saved" : ""} onClick={onSave} aria-label={saved ? "Remove saved story" : "Save story"}>{saved ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}</button>
          <button onClick={() => setMenuOpen((value) => !value)} aria-label="Tune this story" aria-expanded={menuOpen}><MoreHorizontal size={17} /></button>
          {menuOpen && <div className="story-preference-menu">{[["more","More like this"],["less","Less like this"],["hidden","Hide story"],["hide-source",`Hide ${story.source}`]].map(([value,label]) => <button key={value} onClick={() => { onPreference(value as StoryPreference | "hide-source"); setMenuOpen(false); }}>{label}</button>)}</div>}
        </div>
      </div>
      <h2><button onClick={onOpen} className="story-headline">{story.title}</button></h2>
      {story.coverage > 1 && <div className="coverage-note"><Sparkles size={12} /> Covered by {story.coverage} reports</div>}
      {isFallback ? <p className="excerpt-fallback">No publisher excerpt available — <a onClick={openSource} href={story.sourceUrl} target="_blank" rel="noreferrer">open original <ArrowUpRight size={13} /></a></p> : <><div className="excerpt-head"><span className="excerpt-label">Publisher excerpt</span><span className="reading-time">{readingTime(story.summary)}</span></div><p className={`story-excerpt ${expanded ? "expanded" : ""}`}>{story.summary}</p>{story.summary.length > 165 && <button type="button" className="read-more-toggle" onClick={() => setExpanded((value) => !value)}>{expanded ? "Show less" : "Read more"}</button>}</>}
      <footer>
        <button className="primary-action" onClick={onOpen}>Quick read <ArrowUpRight size={15} /></button>
        <button className="ask-action" onClick={onAsk} aria-label={`Ask IntelFlow about ${story.title}`}><Sparkles size={14} /> Ask</button>
        <button className="icon-action" onClick={() => onPreference("more")} aria-label="More like this"><ThumbsUp size={14} /></button>
        <button className="icon-action" onClick={() => onPreference("less")} aria-label="Less like this"><ThumbsDown size={14} /></button>
        <button className="share-action" onClick={onShare} aria-label={`Create and send a story image for ${story.title}`}><Share2 size={15} /> Share</button>
        <a onClick={openSource} href={story.sourceUrl} target="_blank" rel="noreferrer" aria-label={`Open original on ${publisher}`}><ExternalLink size={14} /></a>
      </footer>
    </div>
  </article>;
}

function MiniStory({ story, saved, onSave, onOpen }: { story: Story; saved: boolean; onSave: () => void; onOpen: () => void }) {
  return <article className="mini-story" style={{ "--cat": categoryColor(story) } as CSSProperties}><button onClick={onOpen}><img src={story.image} alt={story.title} onError={(event) => { if (!event.currentTarget.src.endsWith("story-placeholder.svg")) event.currentTarget.src = "/brand/story-placeholder.svg"; }} /><span><small>{storyCategoryLabel(story)}</small>{story.title}</span></button><button className={saved ? "saved" : ""} onClick={onSave} aria-label={saved ? "Remove saved story" : "Save story"}>{saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}</button></article>;
}

function interestForTag(tag: string) {
  const aliases: Record<string, string> = { Policy: "Regulation", Government: "Regulation", Space: "Science", Culture: "Entertainment", Business: "Business", Economy: "Economy", Markets: "Markets", "Personal Finance": "Personal Finance", Technology: "Technology", Startups: "Startups", AI: "AI", India: "India", World: "World", US: "US", Health: "Health", Science: "Science", Sports: "Sports", Cricket: "Cricket", Entertainment: "Entertainment" };
  const known = new Set(interests.map(([key]) => key as string));
  const mapped = aliases[tag] || tag;
  return known.has(mapped) ? mapped : null;
}

function StoryArc({ story, stories, initialAsk = false, followedTopics, onToggleTopic, onSelect, onClose, onShare, onListen }: { story: Story; stories: Story[]; initialAsk?: boolean; followedTopics: string[]; onToggleTopic: (topic: string) => void; onSelect: (story: Story) => void; onClose: () => void; onShare: (story: Story) => void | Promise<void>; onListen: (story: Story) => void }) {
  const dismiss = useModalBack(onClose);
  const dialogRef = useDialogFocus();
  const askRef = useRef<HTMLInputElement | null>(null);
  const askCardRef = useRef<HTMLDivElement | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [articleContext, setArticleContext] = useState<{ context: string; excerpt?: string; method: string } | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<AskAnswer | null>(null);
  const list = stories.length ? stories : [story];
  const index = Math.max(0, list.findIndex((item) => item.id === story.id));
  const goNext = () => { if (index < list.length - 1) onSelect(list[index + 1]); };
  const goPrev = () => { if (index > 0) onSelect(list[index - 1]); else dismiss(); };
  useEffect(() => {
    const items = stories.length ? stories : [story];
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
      else if (event.key === "ArrowRight") { if (event.target instanceof HTMLInputElement) return; if (index < items.length - 1) onSelect(items[index + 1]); }
      else if (event.key === "ArrowLeft") { if (event.target instanceof HTMLInputElement) return; if (index > 0) onSelect(items[index - 1]); else dismiss(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dismiss, index, stories, story, onSelect]);
  useEffect(() => {
    const url = story.sourceUrl;
    setQuestion(""); setAnswer(null);
    if (!url) { setArticleContext(null); return; }
    let active = true; setArticleContext(null);
    fetch(`/api/article-context?url=${encodeURIComponent(url)}`)
      .then((response) => response.ok ? response.json() as Promise<{ context?: string; excerpt?: string; method?: string }> : null)
      .then((data) => { if (active && (data?.context || data?.excerpt)) setArticleContext({ context: data.context || "", excerpt: data.excerpt, method: data.method || "metadata" }); })
      .catch(() => undefined);
    return () => { active = false; };
  }, [story.sourceUrl]);
  useEffect(() => {
    if (!initialAsk) return;
    const timer = window.setTimeout(() => {
      const card = askCardRef.current;
      const scroller = card?.closest(".story-arc") as HTMLElement | null;
      if (card && scroller) {
        const top = card.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 68;
        scroller.scrollTop = Math.max(0, top);
      }
      askRef.current?.focus({ preventScroll: true });
    }, 220);
    return () => window.clearTimeout(timer);
  }, [initialAsk, story.id]);
  const contextBody = articleContext?.excerpt || articleContext?.context || "";
  const showContext = contextBody && contextBody.trim().toLowerCase() !== story.summary.trim().toLowerCase().slice(0, Math.min(70, contextBody.trim().length)) ? contextBody : "";
  const contextMethod = articleContext?.method === "article" ? "structured article text" : articleContext?.method === "metadata" ? "page description" : "opening paragraphs";
  const isFallback = story.summaryOrigin === "neutral-fallback";
  const related = story.related?.filter((item) => item.sourceUrl && item.title) || [];
  const ask = (value: string) => {
    const query = value.trim();
    if (!query) return;
    setQuestion(query);
    setAnswer(answerFromStory(story, query, showContext || contextBody));
  };
  const onTouchStart = (event: React.TouchEvent<HTMLElement>) => { const touch = event.touches[0]; touchStart.current = { x: touch.clientX, y: touch.clientY }; };
  const onTouchEnd = (event: React.TouchEvent<HTMLElement>) => {
    const start = touchStart.current; touchStart.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x; const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    if (dx < 0) goNext(); else goPrev();
  };
  return <div className="story-arc-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) dismiss(); }}>
    <aside ref={dialogRef} tabIndex={-1} onKeyDown={trapDialogFocus} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} className="story-arc" role="dialog" aria-modal="true" aria-label="Quick read" style={{ "--cat": categoryColor(story) } as CSSProperties}>
      <div className="arc-progress"><span style={{ width: `${((index + 1) / list.length) * 100}%` }} /></div>
      <header>
        <div><span className="eyebrow-pill cat-pill"><CategoryGlyph category={story.category} size={13} /> QUICK READ · {storyCategoryLabel(story).toUpperCase()}</span><small>{story.coverage > 1 ? `Covered by ${story.coverage} reports` : story.source} · {story.age}{story.publishedAt ? ` · ${publishedLabel(story.publishedAt)}` : ""}</small></div>
        <div className="arc-nav">
          <button type="button" onClick={goPrev} aria-label="Previous story"><ChevronLeft size={17} /></button>
          <span>{index + 1} / {list.length}</span>
          <button type="button" onClick={goNext} disabled={index >= list.length - 1} aria-label="Next story"><ChevronRight size={17} /></button>
          <button className="arc-close" onClick={dismiss} aria-label="Close story context"><X size={18} /></button>
        </div>
      </header>
      <div className="arc-layout">
        <div className="arc-lead">
          <div className="arc-hero"><img src={story.image} alt={story.title} onError={(event) => { if (!event.currentTarget.src.endsWith("story-placeholder.svg")) event.currentTarget.src = "/brand/story-placeholder.svg"; }} /><span className="story-media-tag"><CategoryGlyph category={story.category} size={13} />{storyCategoryLabel(story)}</span></div>
          <h2>{story.title}</h2>
          <div className="excerpt-head"><span className="excerpt-label">{isFallback ? "No publisher excerpt" : "Publisher excerpt"}</span><span className="reading-time">{readingTime(story.summary)}</span></div>
          <p className="arc-summary">{story.summary}</p>
        </div>
        <section className="arc-insight">
          <div ref={askCardRef} className="ask-card"><span><Sparkles size={13} /> ASK INTELFLOW · GROUNDED IN SOURCES</span><p className="ask-note">Answers quote the publisher excerpt and extracted article text. No invented analysis.</p>
            <div className="ask-prompts">{suggestedQuestions(story).map((prompt) => <button type="button" key={prompt} onClick={() => ask(prompt)}>{prompt}</button>)}</div>
            <form className="ask-form" onSubmit={(event) => { event.preventDefault(); ask(question); }}><input ref={askRef} value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask about this story…" aria-label="Ask IntelFlow about this story" /><button type="submit" disabled={!question.trim()}><Sparkles size={13} /> Ask</button></form>
            {answer && <div className={`ask-answer ${answer.matched ? "" : "unmatched"}`} role="status"><strong>{answer.matched ? "Quoted from the sources" : "Not in the extracted excerpt"}</strong><p>{answer.answer}</p>{answer.sources.length > 0 && <small>{answer.sources.map((source, sourceIndex) => <span key={source.label}>{sourceIndex > 0 ? " · " : ""}<a href={source.url} target="_blank" rel="noreferrer">{source.label} ↗</a></span>)}</small>}</div>}
          </div>
          {showContext && <div className="from-article"><span><Sparkles size={13} /> FROM THE ARTICLE</span><p>{showContext}</p><small>Publisher excerpt extracted from the article page ({contextMethod}) · <a href={story.sourceUrl} target="_blank" rel="noreferrer">open original <ArrowUpRight size={12} /></a></small></div>}
          {(() => { const topics = Array.from(new Set(story.tags.map(interestForTag).filter((topic): topic is string => Boolean(topic)))); if (!topics.length) return null; return <div className="follow-block"><span>FOLLOW TOPICS</span><div className="follow-pills">{topics.map((topic) => { const followed = followedTopics.includes(topic); return <button key={topic} type="button" className={followed ? "followed" : ""} onClick={() => onToggleTopic(topic)} aria-pressed={followed}>{followed ? <Check size={12} /> : <Plus size={12} />}{topic}</button>; })}</div><small>Followed topics shape your For You feed and Daily 7.</small></div>; })()}
          <div className="coverage-block"><span>COVERAGE</span>{related.length ? <ul className="related-list">{related.map((item, itemIndex) => <li key={`${item.sourceUrl}-${itemIndex}`}><Link onClick={() => productEvent("source_opened", { storyId: story.id, topic: story.tags[0], properties: { placement: "coverage" } })} href={`/reader?url=${encodeURIComponent(item.sourceUrl)}&title=${encodeURIComponent(item.title)}&source=${encodeURIComponent(item.source)}`}>{item.title}<ArrowUpRight size={13} /></Link><small>{item.source}{item.age ? ` · ${item.age}` : ""}</small></li>)}</ul> : <p>{story.source} is the attributed publisher for the information currently available.</p>}</div>
        </section>
      </div>
      <footer>
        <button className="listen-action" onClick={() => onListen(story)}><Headphones size={15} /> Listen</button>
        <button className="primary-action share-action" onClick={() => void onShare(story)}><Share2 size={15} /> Share image</button>
        <a href={story.sourceUrl} target="_blank" rel="noreferrer" onClick={() => productEvent("source_opened", { storyId: story.id, topic: story.tags[0] })}><ExternalLink size={14} /> Open original</a>
      </footer>
      <p className="arc-swipe-hint"><ChevronLeft size={13} /> Swipe or use arrow keys between stories · swipe right on the first story to go back <ChevronRight size={13} /></p>
    </aside>
  </div>;
}

function BiteMode({ stories, savedIds, onClose, onSave, onShare, onOpenStory }: { stories: Story[]; savedIds: number[]; onClose: () => void; onSave: (story: Story) => void; onShare: (story: Story) => void; onOpenStory: (story: Story) => void }) {
  const dismiss = useModalBack(onClose);
  const dialogRef = useDialogFocus();
  const [index, setIndex] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const list = stories.length ? stories : [];
  const story = list[Math.min(index, list.length - 1)];
  const goNext = () => setIndex((value) => Math.min(list.length - 1, value + 1));
  const goPrev = () => { if (index > 0) setIndex(index - 1); else dismiss(); };
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
      else if (event.key === "ArrowRight" || event.key === "ArrowDown") { event.preventDefault(); setIndex((value) => Math.min(list.length - 1, value + 1)); }
      else if (event.key === "ArrowLeft" || event.key === "ArrowUp") { event.preventDefault(); if (index > 0) setIndex(index - 1); else dismiss(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dismiss, index, list.length]);
  const onTouchStart = (event: React.TouchEvent<HTMLElement>) => { const touch = event.touches[0]; touchStart.current = { x: touch.clientX, y: touch.clientY }; };
  const onTouchEnd = (event: React.TouchEvent<HTMLElement>) => {
    const start = touchStart.current; touchStart.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x; const dy = touch.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 56) return;
    if (Math.abs(dy) >= Math.abs(dx)) { if (dy < 0) goNext(); else goPrev(); }
    else if (dx < 0) goNext(); else goPrev();
  };
  if (!story) return null;
  const saved = savedIds.includes(story.id);
  return <div className="story-arc-backdrop bite-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) dismiss(); }}>
    <aside ref={dialogRef} tabIndex={-1} onKeyDown={trapDialogFocus} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} className="bite-mode" role="dialog" aria-modal="true" aria-label="Bite mode" style={{ "--cat": categoryColor(story) } as CSSProperties}>
      <div className="arc-progress"><span style={{ width: `${((index + 1) / list.length) * 100}%` }} /></div>
      <header><span className="eyebrow-pill cat-pill"><CategoryGlyph category={story.category} size={13} /> BITE MODE · {storyCategoryLabel(story).toUpperCase()}</span><div className="arc-nav"><span>{index + 1} / {list.length}</span><button className="arc-close" onClick={dismiss} aria-label="Close bite mode"><X size={18} /></button></div></header>
      <div className="bite-body">
        <div className="bite-hero"><img src={story.image} alt={story.title} onError={(event) => { if (!event.currentTarget.src.endsWith("story-placeholder.svg")) event.currentTarget.src = "/brand/story-placeholder.svg"; }} /></div>
        <div className="bite-copy">
          <div className="consumer-meta"><span>{story.source}{story.sourceTier === 3 ? <b className="official-tag">OFFICIAL</b> : null}</span><i className="meta-sep" /><span className="meta-time"><Clock size={12} /> {story.age}</span></div>
          <h2>{story.title}</h2>
          <span className="excerpt-label">Publisher excerpt</span>
          <p>{story.summary}</p>
          <div className="bite-actions">
            <button className="primary-action" onClick={() => onOpenStory(story)}>Read more & ask <Sparkles size={14} /></button>
            <button onClick={() => onSave(story)}>{saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />} {saved ? "Saved" : "Save"}</button>
            <button className="share-action" onClick={() => onShare(story)}><Share2 size={15} /> Share</button>
          </div>
        </div>
      </div>
      <footer><button type="button" onClick={goPrev} disabled={index === 0}><ChevronLeft size={16} /> Previous</button><span>Swipe up / left for the next story</span><button type="button" onClick={goNext} disabled={index >= list.length - 1}>Next <ChevronRight size={16} /></button></footer>
    </aside>
  </div>;
}

function ShareSheet({ story, profile, recapStories, onClose, onSaveProfile, onShare, onShareRecap }: { story: Story; profile: PersonalProfile; recapStories?: Story[]; onClose: () => void; onSaveProfile: (profile: PersonalProfile) => void; onShare: (story: Story) => Promise<void>; onShareRecap?: (stories: Story[]) => Promise<void> }) {
  const dismiss = useModalBack(onClose);
  const dialogRef = useDialogFocus();
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [sharing, setSharing] = useState(false);
  const isRecap = Boolean(recapStories && recapStories.length >= 3);
  useEffect(() => {
    let active = true;
    let objectUrl = "";
    setPreview(""); setError("");
    const render = isRecap && recapStories ? createRecapImage(recapStories.slice(0, 3), profile) : createShareImage(story, profile);
    render
      .then((blob) => { if (!active) return; objectUrl = URL.createObjectURL(blob); setPreview(objectUrl); })
      .catch(() => { if (active) setError("Could not generate the share image."); });
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [story, profile, isRecap, recapStories]);
  useEffect(() => {
    const closeOnEscape = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape") dismiss(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [dismiss]);
  const shareNow = async () => {
    setSharing(true);
    try { if (isRecap && recapStories && onShareRecap) await onShareRecap(recapStories); else await onShare(story); dismiss(); } finally { setSharing(false); }
  };
  const changeTheme = (themeId: PersonalProfile["shareTheme"]) => {
    if ((profile.shareTheme || "midnight") === themeId) return;
    onSaveProfile({ ...profile, shareTheme: themeId });
    productEvent("share_theme_changed", { properties: { theme: themeId, recap: isRecap } });
  };
  return <div className="story-arc-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) dismiss(); }}>
    <aside ref={dialogRef} tabIndex={-1} onKeyDown={trapDialogFocus} className="share-sheet" role="dialog" aria-modal="true" aria-label="Share story image">
      <button className="arc-close" onClick={dismiss} aria-label="Close share preview"><X size={18} /></button>
      <span className="eyebrow-plain">{isRecap ? "TOP 3 RECAP IMAGE" : "SHARE IMAGE"}</span>
      <h2>{isRecap ? "Share today’s Top 3." : "Make it yours."}</h2>
      <p>{isRecap ? "A 1080×1350 recap card with today’s three lead stories and your name in the faded identity band." : "Preview your card before sharing. Your name and role sit in the faded bottom band; the story keeps the top 80%."}</p>
      <div className="share-preview">
        {error ? <p className="share-error">{error}</p> : preview ? <img src={preview} alt={`Share card preview for ${isRecap ? "today’s Top 3" : story.title}`} /> : <div className="share-preview-loading"><i className="shimmer" /><span>Rendering your card…</span></div>}
      </div>
      <div className="share-theme-picker">
        <span className="eyebrow-plain">CARD THEME</span>
        <div className="share-theme-buttons">{SHARE_THEMES.map((theme) => <button key={theme.id} type="button" className={(profile.shareTheme || "midnight") === theme.id ? "selected" : ""} onClick={() => changeTheme(theme.id)} style={{ background: theme.swatch }} aria-label={`${theme.label} theme`} aria-pressed={(profile.shareTheme || "midnight") === theme.id} title={theme.label}>{((profile.shareTheme || "midnight") === theme.id) && <Check size={14} />}</button>)}</div>
        <small>{SHARE_THEMES.find((theme) => theme.id === (profile.shareTheme || "midnight"))?.blurb}</small>
      </div>
      <div className="share-actions">
        <button className="primary-action" onClick={() => void shareNow()} disabled={sharing || !preview}><Share2 size={15} /> {sharing ? "Opening share sheet…" : isRecap ? "Share Top 3" : "Share image"}</button>
        {preview && <a href={preview} download={isRecap ? "intelflow-top3.png" : `intelflow-${story.id}.png`}><Download size={15} /> Save PNG</a>}
      </div>
    </aside>
  </div>;
}


export function PersonalDetails({ profile, onClose, onSave, onGoogleLogin, onSignOut, onDelete }: { profile: PersonalProfile; onClose: () => void; onSave: (profile: PersonalProfile) => void; onGoogleLogin: () => void; onSignOut: () => void; onDelete: () => void }) {
  const [draft, setDraft] = useState<PersonalProfile>({ ...profile, shareTheme: profile.shareTheme || "midnight" });
  const dismiss = useModalBack(onClose);
  const dialogRef = useDialogFocus();
  const uploadPhoto = (file?: File) => {
    if (!file) return;
    void resizePhoto(file)
      .then((photo) => setDraft((current) => ({ ...current, photo })))
      .catch((error: unknown) => window.alert(error instanceof Error ? error.message : "The image could not be used."));
  };
  useEffect(() => {
    const closeOnEscape = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape") dismiss(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [dismiss]);
  return <div className="story-arc-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) dismiss(); }}>
    <aside ref={dialogRef} tabIndex={-1} onKeyDown={trapDialogFocus} className="personal-details" role="dialog" aria-modal="true" aria-label="Personal details">
      <button className="arc-close" onClick={dismiss} aria-label="Close personal details"><X size={18} /></button>
      <span className="eyebrow-plain">YOUR SHARING PROFILE</span>
      <h2>Put your name on the story.</h2>
      <p>Use your Google photo or upload one. Your name, role and card theme appear on images you share.</p>
      {!profile.googleSub && <button className="google-login" onClick={onGoogleLogin}><b>G</b> Continue with Google</button>}
      <div className="profile-top">
        <label className="profile-photo-upload">{draft.photo ? <img src={draft.photo} alt="Your profile" /> : <strong>{draft.name.slice(0, 1) || "+"}</strong>}<input type="file" accept="image/*" onChange={(event) => uploadPhoto(event.target.files?.[0])} /><span><Camera size={13} /> Change photo</span></label>
        <div className="profile-fields">
          <label>Full name<input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Your name" /></label>
          <label>Title or role<input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="e.g. Curious citizen" /></label>
        </div>
      </div>
      <div className="profile-themes">
        <span className="eyebrow-plain">SHARE CARD THEME</span>
        <div className="theme-grid">{SHARE_THEMES.map((theme) => <button key={theme.id} type="button" className={(draft.shareTheme || "midnight") === theme.id ? "selected" : ""} onClick={() => setDraft((current) => ({ ...current, shareTheme: theme.id }))} aria-pressed={(draft.shareTheme || "midnight") === theme.id}><i style={{ background: theme.swatch }} /><span><strong>{theme.label}</strong><small>{theme.blurb}</small></span>{((draft.shareTheme || "midnight") === theme.id) && <Check size={14} />}</button>)}</div>
      </div>
      <button className="profile-save" disabled={!draft.name.trim()} onClick={() => { onSave(draft); dismiss(); }}><Check size={16} /> Save personal details</button>
      {profile.googleSub && <div className="account-actions"><button onClick={onSignOut}><LogOut size={14} /> Sign out</button><button onClick={onDelete}><Trash2 size={14} /> Delete account</button></div>}
    </aside>
  </div>;
}

export function Brand() {
  return <Link className="brand editorial-brand" href="/" aria-label="IntelFlow home"><img className="brand-mark" src="/brand/intelflow-mark.svg" alt="" /><span className="brand-lockup"><span className="wordmark">Intel<strong>Flow</strong></span><small>India’s daily signal</small></span></Link>;
}
