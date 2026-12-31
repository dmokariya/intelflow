"use client";

import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Bookmark, Check, Compass, ListOrdered, LogIn, Moon, Newspaper, SlidersHorizontal, Sparkles, Sun } from "lucide-react";
import { Brand, ConsumerHub, PersonalDetails } from "./consumer-components";
import { SpotArt } from "./brand-art";
import { reportClientError } from "../lib/error-reporting";
import { DEFAULT_APP_CONFIG, normalizeAppConfig, type AppConfig } from "../lib/app-config-shared";
import { createRecapImage, createShareImage } from "../lib/share-card";
import {
  defaultPersonalProfile,
  emptyFeedPreferences,
  interests,
  categoryColor,
  onboardingPersonas,
  productEvent,
  readingTime,
  storage,
  storyCategoryLabel,
  trackEvent,
  type AppPage,
  type FeedMood,
  type FeedPreferences,
  type PersonalProfile,
  type SourceHealth,
  type Story,
  type StoryPreference,
} from "../lib/consumer-types";

const googleClientId = "530840408871-o2dq3b2bfo4346n5at0i44f7oa526h44.apps.googleusercontent.com";
const consumerResetVersion = 4;
const appPages: AppPage[] = ["feed", "headlines", "explore", "saved", "personalize"];

export default function Home() {
  const [ready, setReady] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  const [selected, setSelected] = useState<string[]>(["India", "World", "Entertainment", "Technology", "Sports", "Health"]);
  const [onboardingStep, setOnboardingStep] = useState<"persona" | "topics">("persona");
  const [onboardingPersona, setOnboardingPersona] = useState<string>("");
  const [activeTag, setActiveTag] = useState("For you");
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  const [page, setPage] = useState<AppPage>("feed");
  const [menuOpen, setMenuOpen] = useState(false);
  const [feedStories, setFeedStories] = useState<Story[]>([]);
  // No live story available: show the feed error state instead of fabricated demo content.
  const [feedState, setFeedState] = useState<"loading" | "live" | "error">("loading");
  const [feedError, setFeedError] = useState("");
  const [savedSnapshots, setSavedSnapshots] = useState<Story[]>(() => storage.get("intelflow:saved-stories", []));
  const [personalProfile, setPersonalProfile] = useState<PersonalProfile>(defaultPersonalProfile);
  const [personalOpen, setPersonalOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [appConfig, setAppConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [density, setDensity] = useState<"comfortable" | "compact">("comfortable");
  const [readingStreak, setReadingStreak] = useState<{ count: number; lastDate: string; todayIds: string[] }>({ count: 0, lastDate: "", todayIds: [] });
  const [viewedStories, setViewedStories] = useState<string[]>([]);
  const [feedMood, setFeedMood] = useState<FeedMood>("for-you");
  const [feedPreferences, setFeedPreferences] = useState<FeedPreferences>(emptyFeedPreferences);
  const [feedSessionSeed, setFeedSessionSeed] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState("");
  const [activeSources, setActiveSources] = useState(0);
  const [contributingSources, setContributingSources] = useState(0);
  const [sourceHealth, setSourceHealth] = useState<SourceHealth[]>([]);

  useEffect(() => {
    const appliedResetVersion = storage.get("intelflow:consumer-reset-version", 0);
    if (appliedResetVersion < consumerResetVersion) {
      Object.keys(localStorage)
        .filter((key) => key.startsWith("intelflow:"))
        .forEach((key) => localStorage.removeItem(key));
      sessionStorage.removeItem("intelflow:session-id");
      storage.set("intelflow:consumer-reset-version", consumerResetVersion);
      setSavedSnapshots([]);
    }
    setOnboarded(storage.get("intelflow:onboarded", false));
    const freshInterests = ["India", "World", "Entertainment", "Technology", "Sports", "Health"];
    const interestVersion = storage.get("intelflow:interest-version", 0);
    setSelected(interestVersion < 2 ? freshInterests : storage.get("intelflow:interests", freshInterests));
    if (interestVersion < 2) storage.set("intelflow:interest-version", 2);
    setBookmarks(storage.get("intelflow:bookmarks", []));
    setPersonalProfile({ ...defaultPersonalProfile, ...storage.get("intelflow:personal-profile", defaultPersonalProfile) });
    setViewedStories(storage.get("intelflow:viewed-stories", []));
    setFeedPreferences(storage.get("intelflow:feed-preferences", emptyFeedPreferences));
    setDarkMode(storage.get("intelflow:dark-mode", false));
    setDensity(storage.get<"comfortable" | "compact">("intelflow:density", "comfortable") === "compact" ? "compact" : "comfortable");
    setReadingStreak(storage.get("intelflow:reading-streak", { count: 0, lastDate: "", todayIds: [] }));
    const applyUrlState = () => {
      const parameters = new URLSearchParams(window.location.search);
      const requestedPage = parameters.get("view") as AppPage | null;
      const nextPage = requestedPage && appPages.includes(requestedPage) ? requestedPage : "feed";
      setPage(nextPage);
      setActiveTag(parameters.get("topic") || "For you");
    };
    applyUrlState();
    window.addEventListener("popstate", applyUrlState);
    setReady(true);
    productEvent("session_started");
    loadFeed();
    return () => window.removeEventListener("popstate", applyUrlState);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
    storage.set("intelflow:dark-mode", darkMode);
  }, [darkMode]);

  useEffect(() => {
    let active = true;
    const apply = (value: unknown) => { if (active) setAppConfig(normalizeAppConfig(value)); };
    try {
      const saved = localStorage.getItem("intelflow:remote-config");
      if (saved) apply(JSON.parse(saved));
    } catch { /* ignore malformed cache */ }
    const load = () => fetch("/api/app-config", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!data) return;
        apply(data);
        try { localStorage.setItem("intelflow:remote-config", JSON.stringify(data)); } catch { /* storage can be full */ }
      })
      .catch(() => undefined);
    void load();
    const onVisible = () => { if (document.visibilityState === "visible") void load(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, []);


  useEffect(() => {
    document.documentElement.dataset.density = density;
    storage.set("intelflow:density", density);
  }, [density]);

  useEffect(() => {
    const script = document.createElement("script"); script.src = "https://accounts.google.com/gsi/client"; script.async = true;
    script.onload = () => window.google?.accounts.id.initialize({ client_id: googleClientId, callback: async ({ credential }: { credential: string }) => {
      const response = await fetch("/api/auth/google", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ credential }) });
      if (!response.ok) return;
      const result = await response.json() as { profile: PersonalProfile };
      applyServerProfile(result.profile);
      void loadPersistentSaves();
      productEvent("signed_in", { properties: { provider: "google" } });
      setPersonalOpen(true); trackEvent("google_sign_in", { method: "google" });
    }});
    document.head.appendChild(script); return () => { script.remove(); };
  }, []);

  useEffect(() => {
    fetch("/api/auth/google", { cache: "no-store" }).then((response) => response.ok ? response.json() as Promise<{ profile?: PersonalProfile }> : null).then((result: { profile?: PersonalProfile } | null) => {
      if (!result?.profile) return;
      applyServerProfile(result.profile);
      void loadPersistentSaves();
    }).catch(() => undefined);
  }, []);

  function applyServerProfile(serverProfile: PersonalProfile) {
    setPersonalProfile((current) => {
      const next = { ...serverProfile, title: current.title || serverProfile.title, photo: current.photo || serverProfile.photo, shareTheme: current.shareTheme || serverProfile.shareTheme || "midnight" };
      storage.set("intelflow:personal-profile", next);
      return next;
    });
    if (Array.isArray(serverProfile.interests) && serverProfile.interests.length) {
      setSelected(serverProfile.interests);
      storage.set("intelflow:interests", serverProfile.interests);
      storage.set("intelflow:interest-version", 2);
    }
  }

  async function loadPersistentSaves() {
    const response = await fetch("/api/saves", { cache: "no-store" });
    if (!response.ok) return;
    const result = await response.json() as { stories?: Story[] };
    const stories = result.stories || [];
    if (!stories.length) return;
    const ids = stories.map((story) => story.id);
    setBookmarks((current) => { const next = Array.from(new Set([...current, ...ids])); storage.set("intelflow:bookmarks", next); return next; });
    setSavedSnapshots((current) => {
      const known = new Set(current.map((story) => String(story.id)));
      const next = [...current, ...stories.filter((story) => !known.has(String(story.id)))];
      storage.set("intelflow:saved-stories", next);
      return next;
    });
  }

  function loadFeed(force = false) {
    setRefreshing(true);
    setFeedState((current) => current === "live" ? "live" : "loading");
    setFeedError("");
    fetch(`/api/feed${force ? `?refresh=${Date.now()}` : ""}`, { cache: force ? "no-store" : "default" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Feed unavailable");
        const data = await response.json() as { stories?: Story[]; generatedAt?: string; activeSources?: number; contributingSources?: number; sourceHealth?: SourceHealth[]; sources?: number };
        return { data, offline: response.headers.get("X-IntelFlow-Offline") === "1" };
      })
      .then(({ data, offline }: { data: { stories?: Story[]; generatedAt?: string; activeSources?: number; contributingSources?: number; sourceHealth?: SourceHealth[]; sources?: number }; offline: boolean }) => {
        if (!Array.isArray(data.stories)) throw new Error("Feed response was incomplete");
        setFeedStories(data.stories);
        if (Array.isArray(data.sourceHealth)) setSourceHealth(data.sourceHealth);
        setFeedState(data.stories.length === 0 && (data.activeSources || 0) === 0 ? "error" : "live");
        if (!data.stories.length && (data.activeSources || 0) === 0) setFeedError("No news source responded. Try again in a moment.");
        if (force) setFeedSessionSeed((value) => value + 1);
        if (data.generatedAt) setLastUpdated(`${new Date(data.generatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}${offline ? " · offline copy" : ""}`);
        if (typeof data.activeSources === "number") setActiveSources(data.activeSources);
        if (typeof data.contributingSources === "number") setContributingSources(data.contributingSources);
      })
      .catch((error: unknown) => {
        setFeedState("error");
        setFeedError(error instanceof Error ? error.message : "Feed unavailable");
        reportClientError({ message: error instanceof Error ? error.message : "Feed unavailable", stack: error instanceof Error ? error.stack : "", source: "feed", severity: "warning", context: { force: Boolean(force), offline: typeof navigator !== "undefined" ? !navigator.onLine : false } });
      })
      .finally(() => setRefreshing(false));
  }

  const rankedStories = useMemo(() => {
    const visible = feedStories.filter((story) => feedPreferences.stories[String(story.id)] !== "hidden" && feedPreferences.sources[story.source] !== "hidden");
    const base = activeTag === "For you" ? visible : visible.filter((story) => story.tags.includes(activeTag));
    const unseen = base.filter((story) => !viewedStories.includes(String(story.id)));
    const pool = unseen.length >= 5 ? unseen : base;
    const lightTags = ["Entertainment", "Culture", "Sports", "Cricket", "Science", "Technology", "Health"];
    const lightPool = pool.filter((story) => (story.sourceRole === "light" || story.role === "light") || story.tags.some((tag) => lightTags.includes(tag)));
    const modePool = feedMood === "light" && lightPool.length >= 3 ? lightPool : pool;
    const stableDiscovery = (story: Story) => Math.abs((story.id * 9301 + feedSessionSeed * 49297) % 233280) / 233280;
    const score = (story: Story) => {
      const learned = story.tags.reduce((sum, tag) => sum + (feedPreferences.tags[tag] || 0), 0);
      const explicit = feedPreferences.stories[String(story.id)] === "more" ? 25 : feedPreferences.stories[String(story.id)] === "less" ? -35 : 0;
      if (feedMood === "light") return ((story.sourceRole === "light" || story.role === "light") ? 45 : 0) + (story.tags.some((tag) => lightTags.includes(tag)) ? 20 : -20) + learned + stableDiscovery(story) * 8;
      if (feedMood === "surprise") return stableDiscovery(story) * 70 + (story.coverage > 1 ? 5 : 0) + ((story.sourceRole === "light" || story.role === "light") ? 6 : 0);
      return story.tags.filter((tag) => selected.includes(tag)).length * 12 + learned + explicit + (story.importance || 0) * .08 + stableDiscovery(story) * 5;
    };
    const ordered = [...modePool].sort((a, b) => score(b) - score(a));
    if (feedMood !== "daily-seven") return ordered;
    const chosen: Story[] = [];
    const addUnique = (story?: Story) => { if (story && !chosen.some((item) => item.id === story.id)) chosen.push(story); };
    ordered.filter((story) => (story.sourceRole !== "light" && story.role !== "light")).slice(0, 5).forEach(addUnique);
    const lightPick = ordered.find((story) => (story.sourceRole === "light" || story.role === "light") || story.tags.some((tag) => ["Entertainment", "Culture", "Cricket", "Sports", "Science"].includes(tag)));
    const goodToKnow = ordered.find((story) => !chosen.includes(story) && story !== lightPick && story.tags.some((tag) => ["Technology", "Science", "World", "Economy", "Health", "Explained"].includes(tag))) || ordered.find((story) => !chosen.includes(story) && story !== lightPick);
    addUnique(goodToKnow);
    addUnique(lightPick);
    ordered.forEach((story) => { if (chosen.length < 7) addUnique(story); });
    return chosen.slice(0, 7);
  }, [activeTag, selected, feedStories, viewedStories, feedMood, feedPreferences, feedSessionSeed]);

  function recordStoryPreference(story: Story, preference: StoryPreference | "hide-source") {
    setFeedPreferences((current) => {
      const next: FeedPreferences = { stories: { ...current.stories }, sources: { ...current.sources }, tags: { ...current.tags } };
      if (preference === "hide-source") next.sources[story.source] = "hidden";
      else {
        next.stories[String(story.id)] = preference;
        const change = preference === "more" ? 3 : preference === "less" ? -3 : -1;
        story.tags.forEach((tag) => { next.tags[tag] = Math.max(-12, Math.min(12, (next.tags[tag] || 0) + change)); });
      }
      storage.set("intelflow:feed-preferences", next);
      return next;
    });
    productEvent("story_feedback", { storyId: story.id, topic: story.tags[0], properties: { preference, source: story.source } });
  }

  function updateTopicWeight(tag: string, value: number) {
    setFeedPreferences((current) => {
      const next: FeedPreferences = { stories: { ...current.stories }, sources: { ...current.sources }, tags: { ...current.tags } };
      if (value === 0) delete next.tags[tag]; else next.tags[tag] = Math.max(-6, Math.min(6, value));
      storage.set("intelflow:feed-preferences", next);
      return next;
    });
    productEvent("interests_updated", { properties: { topic: tag, weight: value } });
  }

  function toggleInterest(tag: string) {
    setSelected((current) =>
      current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag],
    );
  }

  function updateInterests(next: string[]) {
    setSelected(next);
    storage.set("intelflow:interests", next);
    storage.set("intelflow:interest-version", 2);
    productEvent("interests_updated", { properties: { interests: next, interest_count: next.length } });
    if (personalProfile.googleSub) {
      void fetch("/api/account", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ interests: next }) }).catch(() => undefined);
    }
  }

  function finishOnboarding() {
    if (selected.length < 3) return;
    storage.set("intelflow:onboarded", true);
    storage.set("intelflow:interests", selected);
    trackEvent("onboarding_completed", { interest_count: selected.length });
    setOnboarded(true);
    navigate("feed");
  }

  function skipOnboarding() {
    storage.set("intelflow:onboarded", true);
    storage.set("intelflow:interests", selected);
    storage.set("intelflow:interest-version", 2);
    trackEvent("onboarding_skipped", { interest_count: selected.length });
    setOnboarded(true);
    navigate("feed");
  }

  function choosePersona(personaId: string) {
    const persona = onboardingPersonas.find((item) => item.id === personaId);
    if (!persona) return;
    setOnboardingPersona(personaId);
    const knownTags = new Set<string>(interests.map(([tag]) => tag));
    const preset = persona.tags.filter((tag) => knownTags.has(tag));
    setSelected(Array.from(new Set([...preset, "India", "World"])).slice(0, 8));
    productEvent("onboarding_persona_selected", { properties: { persona: personaId } });
  }

  function toggleSource(source: string) {
    setFeedPreferences((current) => {
      const next: FeedPreferences = { stories: { ...current.stories }, sources: { ...current.sources }, tags: { ...current.tags } };
      if (next.sources[source] === "hidden") delete next.sources[source];
      else next.sources[source] = "hidden";
      storage.set("intelflow:feed-preferences", next);
      return next;
    });
    productEvent("source_muted_toggled", { properties: { source } });
  }

  function toggleBookmark(id: number) {
    const isSaved = bookmarks.includes(id);
    const story = feedStories.find((item) => item.id === id) || savedSnapshots.find((item) => item.id === id);
    const next = isSaved ? bookmarks.filter((item) => item !== id) : [...bookmarks, id];
    setBookmarks(next);
    storage.set("intelflow:bookmarks", next);
    setSavedSnapshots((current) => {
      const nextSnapshots = isSaved
        ? current.filter((item) => item.id !== id)
        : story && !current.some((item) => item.id === id) ? [...current, story] : current;
      storage.set("intelflow:saved-stories", nextSnapshots);
      return nextSnapshots;
    });
    if (!isSaved) trackEvent("story_bookmarked", { item_id: String(id) });
    productEvent(isSaved ? "story_unsaved" : "story_saved", { storyId: id, topic: story?.tags[0] });
    if (personalProfile.googleSub && story) {
      void fetch(`/api/saves${isSaved ? `?storyId=${id}` : ""}`, {
        method: isSaved ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: isSaved ? undefined : JSON.stringify({ story }),
      }).catch(() => undefined);
    }
  }

  function writeAppUrl(nextPage: AppPage, options: { topic?: string } = {}) {
    const url = new URL(window.location.href);
    url.searchParams.set("view", nextPage);
    url.searchParams.delete("limit");
    url.searchParams.delete("tab");
    url.searchParams.delete("story");
    url.searchParams.delete("tool");
    url.searchParams.delete("impact");
    const topic = options.topic ?? (nextPage === "feed" ? activeTag : "For you");
    if (nextPage === "feed" && topic !== "For you") url.searchParams.set("topic", topic);
    else url.searchParams.delete("topic");
    window.history.pushState({}, "", `${url.pathname}${url.search}${url.hash}`);
  }

  function navigate(next: AppPage) {
    setPage(next);
    setMenuOpen(false);
    writeAppUrl(next);
  }

  function chooseTopic(topic: string) {
    setActiveTag(topic);
    setPage("feed");
    writeAppUrl("feed", { topic });
    productEvent("topic_opened", { topic });
  }

  function openStory(story: Story, callback: () => void) {
    const next = Array.from(new Set([...viewedStories, String(story.id)])).slice(-300);
    setViewedStories(next); storage.set("intelflow:viewed-stories", next);
    const dayString = (offset = 0) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() + offset * 86_400_000));
    const today = dayString(); const yesterday = dayString(-1);
    setReadingStreak((current) => {
      const ids = current.lastDate === today ? Array.from(new Set([...current.todayIds, String(story.id)])) : [String(story.id)];
      let count = current.count;
      if (current.lastDate !== today && ids.length >= 3) count = current.lastDate === yesterday ? current.count + 1 : 1;
      if (current.lastDate && current.lastDate !== today && current.lastDate !== yesterday) count = 0;
      const updated = { count, lastDate: today, todayIds: ids };
      storage.set("intelflow:reading-streak", updated);
      return updated;
    });
    productEvent("story_viewed", { storyId: story.id, topic: story.tags[0] }); callback();
  }

  async function shareStory(story: Story) {
    if (!personalProfile.name) { setPersonalOpen(true); productEvent("share_started", { storyId: story.id, topic: story.tags[0], properties: { login_required: true } }); return; }
    productEvent("share_started", { storyId: story.id, topic: story.tags[0] });
    try {
      const image = await createShareImage(story, personalProfile);
      const file = new File([image], "intelflow-story.png", { type: "image/png" });
      trackEvent("story_image_created", { item_id: String(story.id) });
      if (typeof navigator.share === "function" && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: story.title, text: `${story.title} · ${story.source}\n${story.sourceUrl}` });
        productEvent("share_completed", { storyId: story.id, topic: story.tags[0] });
        return;
      }
      const link = document.createElement("a"); link.href = URL.createObjectURL(image); link.download = "intelflow-story.png"; link.click(); window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      productEvent("share_downloaded", { storyId: story.id, topic: story.tags[0] });
    } catch {
      window.alert("The share image could not be created. Please try again.");
    }
  }

  async function shareRecap(stories: Story[]) {
    if (!personalProfile.name) { setPersonalOpen(true); return; }
    productEvent("share_started", { properties: { kind: "recap" } });
    try {
      const image = await createRecapImage(stories.slice(0, 3), personalProfile);
      const file = new File([image], "intelflow-top3.png", { type: "image/png" });
      const text = `Today’s Top 3 from IntelFlow:\n\n${stories.slice(0, 3).map((story, index) => `${index + 1}. ${story.title} · ${story.source}\n${story.sourceUrl}`).join("\n\n")}`;
      if (typeof navigator.share === "function" && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "IntelFlow — Today’s Top 3", text });
        productEvent("share_completed", { properties: { kind: "recap" } });
        return;
      }
      const link = document.createElement("a"); link.href = URL.createObjectURL(image); link.download = "intelflow-top3.png"; link.click(); window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      productEvent("share_downloaded", { properties: { kind: "recap" } });
    } catch {
      window.alert("The recap image could not be created. Please try again.");
    }
  }

  function openGoogleLogin() { window.google?.accounts.id.prompt(); }
  function savePersonalProfile(next: PersonalProfile) { setPersonalProfile(next); storage.set("intelflow:personal-profile", next); if(next.googleSub)void fetch("/api/account",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({...next,interests:selected})}).then((response)=>{if(!response.ok)window.alert("Your profile was saved on this device, but the account copy could not be updated. The photo may be too large.");}).catch(()=>undefined); productEvent("profile_updated"); }
  async function signOut(){await fetch("/api/auth/google",{method:"DELETE"});setPersonalProfile(defaultPersonalProfile);storage.set("intelflow:personal-profile",defaultPersonalProfile);setBookmarks([]);setSavedSnapshots([]);storage.set("intelflow:bookmarks",[]);storage.set("intelflow:saved-stories",[]);productEvent("signed_out");setPersonalOpen(false);}
  async function deleteAccount(){if(!window.confirm("Delete your IntelFlow account, saved stories and personal profile?"))return;productEvent("account_deleted");await fetch("/api/account",{method:"DELETE"});setPersonalProfile(defaultPersonalProfile);setBookmarks([]);setSavedSnapshots([]);storage.set("intelflow:personal-profile",defaultPersonalProfile);storage.set("intelflow:bookmarks",[]);storage.set("intelflow:saved-stories",[]);setPersonalOpen(false);}

  if (!ready) return (
    <main className="loading-shell" aria-label="Loading IntelFlow">
      <section className="loading-hero">
        <span>YOUR DAILY SIGNAL</span>
        <h1>Your daily briefing, clearly sourced.</h1>
        <p>India-first policy, markets, technology and culture — clustered, attributed and linked back to the publisher.</p>
        <p className="loading-byline">By Dinesh Mokariya · <a href="https://www.mokariya.com">mokariya.com</a></p>
      </section>
    </main>
  );

  if (!onboarded) {
    const activePersona = onboardingPersonas.find((item) => item.id === onboardingPersona);
    const personaTags: string[] = activePersona ? [...activePersona.tags] : [];
    const samples = activePersona
      ? feedStories.filter((story) => (story.sourceRole !== "light" && story.role !== "light") && story.tags.some((tag) => personaTags.includes(tag))).slice(0, 3)
      : [];
    const step = onboardingStep === "persona" ? 0 : 1;
    return (
      <main className="onboarding-shell">
        <header className="onboarding-brand">
          <Brand />
          <div className="onboarding-progress" aria-label={`Step ${step + 1} of 2`}>
            <span>{step + 1} / 2</span>
            <div><i className={step >= 0 ? "active" : ""} /><i className={step >= 1 ? "active" : ""} /></div>
          </div>
        </header>
        <div className={`onboarding-layout step-${onboardingStep}`}>
          {onboardingStep === "persona" ? (
            <>
              <section className="onboarding-copy">
                <span className="eyebrow-pill"><Sparkles size={14} /> YOUR DAILY BRIEF</span>
                <h1>What should your brief <em>sound like?</em></h1>
                <p>Choose a starting point. You’ll see real live stories from that lane, then pick the topics you care about. No account needed.</p>
                <div className="onboarding-spot"><SpotArt name="briefing" /></div>
                <div className="onboarding-points">
                  <span><i><Check size={12} /></i> 40 verified public sources</span>
                  <span><i><Check size={12} /></i> Every story attributed and linked</span>
                  <span><i><Check size={12} /></i> No paid AI rewriting</span>
                </div>
              </section>
              <section className="onboarding-panel">
                <div className="onboarding-personas" aria-label="Choose a briefing persona">
                  {onboardingPersonas.map((persona) => (
                    <button key={persona.id} type="button" className={`persona-card ${onboardingPersona === persona.id ? "selected" : ""}`} onClick={() => choosePersona(persona.id)} aria-pressed={onboardingPersona === persona.id}>
                      <span className="persona-icon">{persona.icon}</span>
                      <strong>{persona.label}</strong>
                      <small>{persona.blurb}</small>
                      <i className="persona-mark">{onboardingPersona === persona.id ? <Check size={14} /> : <ArrowRight size={14} />}</i>
                    </button>
                  ))}
                </div>
                {onboardingPersona && (
                  <section className="onboarding-samples" aria-label="Live sample stories">
                    <div className="samples-head"><span className="eyebrow-plain">LIVE SAMPLE · {activePersona?.label.toUpperCase()}</span><small>Real stories from today’s feed</small></div>
                    {feedState === "loading" && !samples.length ? <p className="onboarding-sample-empty">Checking live sources…</p> : samples.length ? (
                      <div className="sample-grid">{samples.map((story) => <article key={story.id} style={{ "--cat": categoryColor(story) } as CSSProperties}><img src={story.image} alt={story.title} onError={(event) => { if (!event.currentTarget.src.endsWith("story-placeholder.svg")) event.currentTarget.src = "/brand/story-placeholder.svg"; }} /><div><small>{storyCategoryLabel(story)} · {story.source} · {story.age}</small><strong>{story.title}</strong><p>{story.summary}</p><em>{readingTime(story.summary)}</em></div></article>)}</div>
                    ) : <p className="onboarding-sample-empty">No matching live stories right now — you can still continue and edit topics.</p>}
                  </section>
                )}
              </section>
              <footer className="onboarding-footer">
                <span>{activePersona ? activePersona.label : "Pick a lane to preview live stories"}</span>
                <div>
                  <button type="button" className="onboarding-skip" onClick={skipOnboarding}>Skip for now</button>
                  <button disabled={!onboardingPersona} onClick={() => setOnboardingStep("topics")}>Choose topics <ArrowRight size={15} /></button>
                </div>
              </footer>
            </>
          ) : (
            <>
              <section className="onboarding-copy">
                <span className="eyebrow-pill"><Sparkles size={14} /> PERSONALISE</span>
                <h1>What are you <em>curious about?</em></h1>
                <p>Pick what you care about. No account needed; you can change this anytime.</p>
                <div className="onboarding-spot"><SpotArt name="sources" /></div>
                <div className="onboarding-points">
                  <span><i><Check size={12} /></i> {selected.length} topics selected</span>
                  <span><i><Check size={12} /></i> Your feed adapts to what you open</span>
                </div>
              </section>
              <section className="onboarding-panel">
                <div className="interest-grid" aria-label="Choose your interests">
                  {interests.map(([tag, label, icon]) => {
                    const isSelected = selected.includes(tag);
                    return (
                      <button
                        key={tag}
                        className={`interest-card ${isSelected ? "selected" : ""}`}
                        onClick={() => toggleInterest(tag)}
                        aria-pressed={isSelected}
                      >
                        <span className="interest-icon">{icon}</span>
                        <span>{label}</span>
                        <span className="interest-check">{isSelected ? <Check size={13} /> : "+"}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
              <footer className="onboarding-footer">
                <span>{selected.length} selected · choose at least 3</span>
                <div>
                  <button type="button" className="onboarding-skip" onClick={() => setOnboardingStep("persona")}><ArrowLeft size={14} /> Back</button>
                  <button disabled={selected.length < 3} onClick={finishOnboarding}>Start my brief <ArrowRight size={15} /></button>
                </div>
              </footer>
            </>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="app-shell" data-flag-ask={appConfig.features.ask ? "on" : "off"} data-flag-listen={appConfig.features.listen ? "on" : "off"} data-flag-share={appConfig.features.shareCards ? "on" : "off"} data-flag-bite={appConfig.features.biteMode ? "on" : "off"} data-flag-notifications={appConfig.features.notifications ? "on" : "off"}>
      <header className="topbar">
        <Brand />
        <span className="distributor-badge">YOUR DAILY SIGNAL</span>
        <div className="top-actions">
          <button className="theme-toggle" aria-label={darkMode ? "Use light mode" : "Use dark mode"} aria-pressed={darkMode} onClick={() => setDarkMode((value) => !value)}>{darkMode ? <Sun size={18} /> : <Moon size={18} />}</button>
          <Link className="support-link" href="/contact">Contact us</Link>
          {personalProfile.googleSub ? <button className="avatar-button" aria-label="Open account and site menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((value) => !value)}>{personalProfile.photo ? <img src={personalProfile.photo} alt="" referrerPolicy="no-referrer" /> : personalProfile.name?.trim().charAt(0).toUpperCase() || "IF"}</button> : <button className="top-google-login" onClick={openGoogleLogin}><LogIn size={15} /><span className="google-label-full">Sign in</span><span className="google-label-short">Sign in</span></button>}
        </div>
        {menuOpen && (
          <div className="profile-menu">
            <span className="profile-menu-label">YOUR INTELFLOW</span>
            <strong>{personalProfile.name || "Your IntelFlow"}</strong>
            <span>Personal details and your public sharing profile.</span>
            <button onClick={() => { setMenuOpen(false); setPersonalOpen(true); }}>Personal details</button>
            <button onClick={() => { setFeedPreferences(emptyFeedPreferences); storage.set("intelflow:feed-preferences", emptyFeedPreferences); setMenuOpen(false); }}>Reset hidden stories</button>
            <div className="profile-menu-links">
              <Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/disclosure">Disclosure</Link><Link href="/contact">Contact us</Link>
            </div>
          </div>
        )}
      </header>
      {appConfig.announcement.enabled && appConfig.announcement.text ? (
        <div className="app-announcement" role="status">
          <span>{appConfig.announcement.text}</span>
          {appConfig.announcement.href ? <a href={appConfig.announcement.href} target={appConfig.announcement.href.startsWith("http") ? "_blank" : undefined} rel={appConfig.announcement.href.startsWith("http") ? "noreferrer" : undefined}>{appConfig.announcement.label}</a> : null}
        </div>
      ) : null}

      <nav className="primary-nav" aria-label="Primary navigation">
        <button className={page === "feed" ? "active" : ""} onClick={() => navigate("feed")}><Newspaper size={18} /><b>Feed</b></button>
        <button className={page === "headlines" ? "active" : ""} onClick={() => navigate("headlines")}><ListOrdered size={18} /><b>Headlines</b></button>
        <button className={page === "explore" ? "active" : ""} onClick={() => navigate("explore")}><Compass size={18} /><b>Explore</b></button>
        <button className={page === "saved" ? "active" : ""} onClick={() => navigate("saved")}><Bookmark size={18} /><b>Library</b></button>
        <button className={page === "personalize" ? "active" : ""} onClick={() => navigate("personalize")}><SlidersHorizontal size={18} /><b>Personalize</b></button>
      </nav>

      <div className="app-main">

      <div className={`feed-status ${feedState} ${refreshing ? "refreshing" : ""}`} role="status" title={sourceHealth.filter((source) => source.status !== "live").map((source) => `${source.name}: ${source.status}`).join("\n") || undefined}>
        <span className="status-dot" aria-hidden="true" />
        <span className="feed-status-text">
          {feedState === "loading" ? "Loading live briefing…" : feedState === "error" ? (feedStories.length ? `Refresh failed. Showing the last successful briefing${lastUpdated ? ` from ${lastUpdated}` : ""}.` : "Live feed unavailable. Headlines below are not shown until a source responds.") : `${contributingSources || activeSources} publishers${lastUpdated ? ` · updated ${lastUpdated}` : ""}${sourceHealth.some((source) => source.status !== "live") ? ` · ${sourceHealth.filter((source) => source.status !== "live").length} limited` : ""}`}
        </span>
        {feedState === "error" && <button type="button" onClick={() => loadFeed(true)}>Retry</button>}
      </div>

      <ConsumerHub
        page={page}
        stories={rankedStories}
        savedStories={Array.from(new Map([...savedSnapshots, ...feedStories.filter((story) => bookmarks.includes(Number(story.id)))].map((story) => [String(story.id), story])).values())}
        bookmarks={bookmarks}
        interests={selected}
        activeTopic={activeTag}
        refreshing={refreshing}
        lastUpdated={lastUpdated}
        feedState={feedState}
        feedError={feedError}
        activeSources={activeSources}
        contributingSources={contributingSources}
        onRefresh={() => { productEvent("feed_refreshed", { properties: { viewed_count: viewedStories.length } }); loadFeed(true); }}
        onNavigate={navigate}
        onChooseTopic={chooseTopic}
        onToggleBookmark={toggleBookmark}
        onShare={shareStory}
        onOpenStory={openStory}
        feedMood={feedMood}
        onMoodChange={setFeedMood}
        onStoryPreference={recordStoryPreference}
        onUpdateInterests={updateInterests}
        sourceHealth={sourceHealth}
        feedPreferences={feedPreferences}
        onToggleSource={toggleSource}
        profile={personalProfile}
        appearance={darkMode ? "dark" : "light"}
        density={density}
        onOpenProfile={() => setPersonalOpen(true)}
        onSaveProfile={savePersonalProfile}
        onChangeAppearance={(value) => setDarkMode(value === "dark")}
        onChangeDensity={setDensity}
        onUpdateTopicWeight={updateTopicWeight}
        readTodayCount={readingStreak.lastDate === new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()) ? readingStreak.todayIds.length : 0}
        onShareRecap={shareRecap}
        readingStreakCount={[new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()), new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() - 86_400_000))].includes(readingStreak.lastDate) ? readingStreak.count : 0}
      />

      </div>
      {personalOpen && <PersonalDetails profile={personalProfile} onClose={() => setPersonalOpen(false)} onSave={savePersonalProfile} onGoogleLogin={openGoogleLogin} onSignOut={signOut} onDelete={deleteAccount} />}
    </main>
  );
}
