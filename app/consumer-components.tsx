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
  ExternalLink,
  LogOut,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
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
    const onPop = () => { if (!window.history.state?.intelflowModal) closeRef.current(); };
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

export function ConsumerHub({ page, stories, savedStories, bookmarks, interests: selectedInterests, activeTopic, refreshing, lastUpdated, feedState, feedError, activeSources, contributingSources, feedMood, onRefresh, onNavigate, onChooseTopic, onToggleBookmark, onShare, onOpenStory, onMoodChange, onStoryPreference, onUpdateInterests, sourceHealth, feedPreferences, onToggleSource }: {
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
}) {
  const [storyArc, setStoryArc] = useState<Story | null>(null);
  const [interestsOpen, setInterestsOpen] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(() => storage.get("intelflow:stop-feedback", false));
  const [searchQuery, setSearchQuery] = useState("");
  const [searchState, setSearchState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [searchResults, setSearchResults] = useState<Story[]>([]);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<number | null>(null);
  const currentStories = page === "saved" ? savedStories : stories;
  const topicGroups = selectedInterests.map((topic) => ({ topic, stories: stories.filter((story) => story.tags.includes(topic)).slice(0, 3) })).filter((group) => group.stories.length);
  const sourceNames = Array.from(new Set([...stories.map((story) => story.source), ...sourceHealth.map((item) => item.name)])).sort();
  const openStoryArc = (story: Story) => onOpenStory(story, () => { productEvent("storyarc_opened", { storyId: story.id, topic: story.tags[0] }); setStoryArc(story); });
  const submitFeedback = (reason: string) => { productEvent("scroll_feedback", { properties: { reason } }); storage.set("intelflow:stop-feedback", true); setFeedbackSent(true); };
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

  if (page === "explore") return <section className="consumer-surface explore-surface if-enter">
    <header className="consumer-heading"><div><span className="eyebrow-pill"><Sparkles size={13} /> EXPLORE</span><h1>Follow your curiosity.</h1><p>Choose a lane, search today and the archive, or tune which publishers reach your feed.</p></div></header>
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
    <div className="topic-pills" aria-label="Topics you follow">{selectedInterests.map((topic) => <button key={topic} className={activeTopic === topic ? "active" : ""} onClick={() => onChooseTopic(topic)}>{topic}</button>)}</div>
    {!topicGroups.length && <div className="consumer-empty"><span><Sparkles size={22} /></span><h2>{feedState === "loading" ? "Checking live sources…" : "No topic stories yet."}</h2><p>Try another interest or open your main feed.</p><button onClick={() => onNavigate("feed")}>Open today’s briefing</button></div>}
    <div className="topic-hubs">{topicGroups.map(({ topic, stories: groupStories }) => <section key={topic} className="topic-hub"><div><span>{topic}</span><button onClick={() => onChooseTopic(topic)}>Open <ArrowUpRight size={14} /></button></div>{groupStories.map((story) => <MiniStory key={story.id} story={story} saved={bookmarks.includes(story.id)} onSave={() => saveWithToast(story)} onOpen={() => openStoryArc(story)} />)}</section>)}</div>
    <section className="source-manager" aria-label="Sources">
      <div className="source-manager-head"><div><span className="eyebrow-plain">SOURCES</span><h2>Choose your publishers.</h2><p>Muted sources stay out of your feed; you can bring them back anytime.</p></div><small>{sourceNames.length} sources</small></div>
      <div className="source-chips">{sourceNames.map((name) => { const muted = feedPreferences.sources[name] === "hidden"; const health = sourceHealth.find((item) => item.name === name); return <button key={name} type="button" className={muted ? "muted" : ""} onClick={() => onToggleSource(name)} aria-pressed={!muted}><i className={`source-dot ${muted ? "off" : health && health.status !== "live" ? "limited" : "on"}`} /><strong>{name}</strong><span>{muted ? "Muted · tap to follow" : health && health.status !== "live" ? `Limited (${health.status})` : "Following"}</span></button>; })}</div>
    </section>
    <footer className="feed-footer-byline"><span>By <a href="https://www.mokariya.com">Dinesh Mokariya</a></span><span>·</span><Link href="/disclosure">How IntelFlow works</Link></footer>
    {storyArc && <StoryArc story={storyArc} stories={currentStories} onSelect={(next) => onOpenStory(next, () => { productEvent("storyarc_opened", { storyId: next.id, topic: next.tags[0] }); setStoryArc(next); })} onClose={() => setStoryArc(null)} onShare={onShare} />}
    <div className={`if-toast ${toast ? "show" : ""}`} role="status" aria-live="polite">{toast}</div>
  </section>;

  const loadingFeed = feedState === "loading" && !currentStories.length && page !== "saved";
  const feedDate = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "short" }).format(new Date()).toUpperCase();
  return <section className="consumer-surface if-enter">
    {page === "feed" && <header className="feed-heading"><div><span className="eyebrow-pill"><i className="live-dot" /> {activeTopic === "For you" ? feedDate : activeTopic.toUpperCase()}</span><h1>Today’s briefing.</h1><p>{(contributingSources || activeSources) ? `${contributingSources || activeSources} publishers${lastUpdated ? ` · updated ${lastUpdated}` : ""}` : "Fresh stories, with the source attached."}</p></div><button className={`refresh-button ${refreshing ? "is-refreshing" : ""}`} onClick={onRefresh} disabled={refreshing} aria-label="Refresh stories"><RefreshCw size={18} /></button></header>}
    {page === "saved" && <header className="feed-heading"><div><span className="eyebrow-pill"><Bookmark size={13} /> YOUR LIBRARY</span><h1>Worth keeping.</h1><p>{currentStories.length ? `${currentStories.length} saved ${currentStories.length === 1 ? "story" : "stories"} · synced with your profile` : "Stories you save stay here, even after they leave the feed."}</p></div></header>}
    {page === "feed" && <div className="feed-mode-row"><div className="feed-moods" aria-label="Choose feed mode">{([["for-you","For You"],["light","Light & Trending"],["surprise","Surprise Me"],["daily-seven","Daily 7"]] as Array<[FeedMood,string]>).map(([value,label]) => <button key={value} className={feedMood === value ? "active" : ""} onClick={() => { onMoodChange(value); productEvent("feed_mode_changed", { properties: { mode: value } }); }}>{label}</button>)}</div><button className="edit-interests" onClick={() => setInterestsOpen(true)}><SlidersHorizontal size={14} /> Edit interests</button></div>}
    {page === "feed" && feedMood === "daily-seven" && <div className="daily-seven-progress"><div><Sparkles size={16} /><strong>Your Daily 7</strong></div><span>Five essential reads, one to broaden you, one light story. A clear finish.</span></div>}
    {loadingFeed ? <FeedSkeleton /> : !currentStories.length ? <div className="consumer-empty"><span><Bookmark size={22} /></span><h2>{feedState === "loading" ? "Checking live sources…" : feedState === "error" ? "The live feed is unavailable." : page === "saved" ? "Nothing saved yet." : "No stories match this view."}</h2><p>{feedState === "error" ? feedError || "The publishers did not respond. Try again in a moment." : page === "saved" ? "Tap the bookmark on any story. It stays here even after it leaves the feed." : "Choose another topic or refresh the briefing."}</p>{feedState === "error" ? <button onClick={onRefresh}>Retry</button> : <button onClick={() => onNavigate("feed")}>Open today’s briefing</button>}</div> : <div className="consumer-feed">{currentStories.map((story, index) => <ConsumerStory key={story.id} story={story} index={index} saved={bookmarks.includes(story.id)} onSave={() => saveWithToast(story)} onOpen={() => openStoryArc(story)} onShare={() => void onShare(story)} onPreference={(preference) => onStoryPreference(story, preference)} />)}</div>}
    {page === "feed" && feedMood === "daily-seven" && currentStories.length > 0 && <div className="daily-seven-finish"><span><Check size={18} /></span><strong>You’re caught up.</strong><p>Come back later for a fresh seven.</p></div>}
    {page !== "saved" && <button className="discover-more" onClick={() => onNavigate("explore")}><span><Sparkles size={16} /> Explore your topics</span><ArrowUpRight size={17} /></button>}
    {page === "feed" && !feedbackSent && <aside className="scroll-feedback"><div><span className="eyebrow-plain">ONE QUICK QUESTION</span><strong>What made you stop scrolling?</strong></div><div>{[["useful_story","Found something useful"],["caught_up","I’m caught up"],["repetitive","Too repetitive"],["not_relevant","Not relevant"]].map(([value,label]) => <button key={value} onClick={() => submitFeedback(value)}>{label}</button>)}</div></aside>}
    <footer className="feed-footer-byline"><span>By <a href="https://www.mokariya.com">Dinesh Mokariya</a></span><span>·</span><Link href="/disclosure">How IntelFlow works</Link></footer>
    {storyArc && <StoryArc story={storyArc} stories={currentStories} onSelect={(next) => onOpenStory(next, () => { productEvent("storyarc_opened", { storyId: next.id, topic: next.tags[0] }); setStoryArc(next); })} onClose={() => setStoryArc(null)} onShare={onShare} />}
    {interestsOpen && <InterestEditor selected={selectedInterests} onClose={() => setInterestsOpen(false)} onSave={(next) => { onUpdateInterests(next); setInterestsOpen(false); }} />}
    <div className={`if-toast ${toast ? "show" : ""}`} role="status" aria-live="polite">{toast}</div>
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

function ConsumerStory({ story, index, saved, onSave, onOpen, onShare, onPreference }: { story: Story; index: number; saved: boolean; onSave: () => void; onOpen: () => void; onShare: () => void; onPreference: (preference: StoryPreference | "hide-source") => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const isFallback = story.summaryOrigin === "neutral-fallback";
  const publisher = publisherShortName(story.source);
  const openSource = () => productEvent("source_opened", { storyId: story.id, topic: story.tags[0] });
  return <article className={`consumer-story ${index === 0 ? "featured" : ""}`} style={{ "--cat": categoryColor(story) } as CSSProperties}>
    <button className="story-media" onClick={onOpen} aria-label={`Quick read: ${story.title}`}>
      <img src={story.image} alt={story.title} loading={index > 2 ? "lazy" : "eager"} onError={(event) => { if (!event.currentTarget.src.endsWith("story-placeholder.svg")) event.currentTarget.src = "/brand/story-placeholder.svg"; }} />
      <span className="story-media-tag"><i />{storyCategoryLabel(story)}</span>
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
      {isFallback ? <p className="excerpt-fallback">No publisher excerpt available — <a onClick={openSource} href={story.sourceUrl} target="_blank" rel="noreferrer">open original <ArrowUpRight size={13} /></a></p> : <><div className="excerpt-head"><span className="excerpt-label">Publisher excerpt</span><span className="reading-time">{readingTime(story.summary)}</span></div><p className="story-excerpt">{story.summary}</p></>}
      <footer>
        <button className="primary-action" onClick={onOpen}>Quick read <ArrowUpRight size={15} /></button>
        <button onClick={onShare} aria-label={`Create and send a story image for ${story.title}`}><Share2 size={15} /> Share</button>
        <a onClick={openSource} href={story.sourceUrl} target="_blank" rel="noreferrer" aria-label={`Open original on ${publisher}`}><ExternalLink size={14} /> Original</a>
      </footer>
    </div>
  </article>;
}

function MiniStory({ story, saved, onSave, onOpen }: { story: Story; saved: boolean; onSave: () => void; onOpen: () => void }) {
  return <article className="mini-story" style={{ "--cat": categoryColor(story) } as CSSProperties}><button onClick={onOpen}><img src={story.image} alt={story.title} onError={(event) => { if (!event.currentTarget.src.endsWith("story-placeholder.svg")) event.currentTarget.src = "/brand/story-placeholder.svg"; }} /><span><small>{storyCategoryLabel(story)}</small>{story.title}</span></button><button className={saved ? "saved" : ""} onClick={onSave} aria-label={saved ? "Remove saved story" : "Save story"}>{saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}</button></article>;
}

function StoryArc({ story, stories, onSelect, onClose, onShare }: { story: Story; stories: Story[]; onSelect: (story: Story) => void; onClose: () => void; onShare: (story: Story) => Promise<void> }) {
  const dismiss = useModalBack(onClose);
  const dialogRef = useDialogFocus();
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [articleContext, setArticleContext] = useState<{ context: string; excerpt?: string; method: string } | null>(null);
  const list = stories.length ? stories : [story];
  const index = Math.max(0, list.findIndex((item) => item.id === story.id));
  const goNext = () => { if (index < list.length - 1) onSelect(list[index + 1]); };
  const goPrev = () => { if (index > 0) onSelect(list[index - 1]); else dismiss(); };
  useEffect(() => {
    const items = stories.length ? stories : [story];
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
      else if (event.key === "ArrowRight") { if (index < items.length - 1) onSelect(items[index + 1]); }
      else if (event.key === "ArrowLeft") { if (index > 0) onSelect(items[index - 1]); else dismiss(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dismiss, index, stories, story, onSelect]);
  useEffect(() => {
    const url = story.sourceUrl;
    if (!url) { setArticleContext(null); return; }
    let active = true; setArticleContext(null);
    fetch(`/api/article-context?url=${encodeURIComponent(url)}`)
      .then((response) => response.ok ? response.json() as Promise<{ context?: string; excerpt?: string; method?: string }> : null)
      .then((data) => { if (active && (data?.context || data?.excerpt)) setArticleContext({ context: data.context || "", excerpt: data.excerpt, method: data.method || "metadata" }); })
      .catch(() => undefined);
    return () => { active = false; };
  }, [story.sourceUrl]);
  const contextBody = articleContext?.excerpt || articleContext?.context || "";
  const showContext = contextBody && contextBody.trim().toLowerCase() !== story.summary.trim().toLowerCase().slice(0, Math.min(70, contextBody.trim().length)) ? contextBody : "";
  const contextMethod = articleContext?.method === "article" ? "structured article text" : articleContext?.method === "metadata" ? "page description" : "opening paragraphs";
  const isFallback = story.summaryOrigin === "neutral-fallback";
  const related = story.related?.filter((item) => item.sourceUrl && item.title) || [];
  const publisher = publisherShortName(story.source);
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
        <div><span className="eyebrow-pill cat-pill"><i /> QUICK READ · {storyCategoryLabel(story).toUpperCase()}</span><small>{story.coverage > 1 ? `Covered by ${story.coverage} reports` : story.source} · {story.age}{story.publishedAt ? ` · ${publishedLabel(story.publishedAt)}` : ""}</small></div>
        <div className="arc-nav">
          <button type="button" onClick={goPrev} aria-label="Previous story"><ChevronLeft size={17} /></button>
          <span>{index + 1} / {list.length}</span>
          <button type="button" onClick={goNext} disabled={index >= list.length - 1} aria-label="Next story"><ChevronRight size={17} /></button>
          <button className="arc-close" onClick={dismiss} aria-label="Close story context"><X size={18} /></button>
        </div>
      </header>
      <div className="arc-layout">
        <div className="arc-lead">
          <div className="arc-hero"><img src={story.image} alt={story.title} onError={(event) => { if (!event.currentTarget.src.endsWith("story-placeholder.svg")) event.currentTarget.src = "/brand/story-placeholder.svg"; }} /><span className="story-media-tag"><i />{storyCategoryLabel(story)}</span></div>
          <h2>{story.title}</h2>
          <div className="excerpt-head"><span className="excerpt-label">{isFallback ? "No publisher excerpt" : "Publisher excerpt"}</span><span className="reading-time">{readingTime(story.summary)}</span></div>
          <p className="arc-summary">{story.summary}</p>
        </div>
        <section className="arc-insight">
          {showContext && <div className="from-article"><span><Sparkles size={13} /> FROM THE ARTICLE</span><p>{showContext}</p><small>Publisher excerpt extracted from the article page ({contextMethod}) · <a href={story.sourceUrl} target="_blank" rel="noreferrer">open original <ArrowUpRight size={12} /></a></small></div>}
          <div className="coverage-block"><span>COVERAGE</span>{related.length ? <ul className="related-list">{related.map((item, itemIndex) => <li key={`${item.sourceUrl}-${itemIndex}`}><Link onClick={() => productEvent("source_opened", { storyId: story.id, topic: story.tags[0], properties: { placement: "coverage" } })} href={`/reader?url=${encodeURIComponent(item.sourceUrl)}&title=${encodeURIComponent(item.title)}&source=${encodeURIComponent(item.source)}`}>{item.title}<ArrowUpRight size={13} /></Link><small>{item.source}{item.age ? ` · ${item.age}` : ""}</small></li>)}</ul> : <p>{story.source} is the attributed publisher for the information currently available.</p>}</div>
        </section>
      </div>
      <footer>
        <button className="primary-action" onClick={() => void onShare(story)}><Share2 size={15} /> Share image</button>
        <a href={story.sourceUrl} target="_blank" rel="noreferrer" onClick={() => productEvent("source_opened", { storyId: story.id, topic: story.tags[0] })}><ExternalLink size={14} /> Open original on {publisher}</a>
      </footer>
      <p className="arc-swipe-hint"><ChevronLeft size={13} /> Swipe or use arrow keys between stories · swipe right on the first story to go back <ChevronRight size={13} /></p>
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
