import type { Metadata } from "next";
import { LegalLayout } from "../legal-layout";

export const metadata: Metadata = {
  title: "Cookie & local storage notice",
  alternates: { canonical: "/cookies" },
};

export default function Cookies() {
  return <LegalLayout kicker="PRIVACY" title="Cookie & local storage notice">
    <p className="legal-callout">IntelFlow uses browser/application storage for the app to work and optional analytics cookies/identifiers only after you choose “Allow analytics”. We do not use advertising cookies or sell personal data.</p>
    <h2>Necessary storage (always on)</h2>
    <ul>
      <li><strong>Session cookie</strong> (<code>intelflow_google_session</code>): HttpOnly, Secure, SameSite=Lax cookie that stores a Google ID token if you choose to sign in, so saved stories and interests sync.</li>
      <li><strong>App preferences</strong> in local storage: onboarding status, interests, bookmarks and saved story snapshots, feed preferences and topic weights, reading streak, theme/density, share-card theme, notification preferences, privacy/crash-report choice, analytics consent choice and random anonymous/session IDs.</li>
      <li><strong>Offline cache</strong>: a service worker caches the app shell and the last successful briefing so the app works offline. It never caches auth, saves, shares or account APIs.</li>
    </ul>
    <h2>Optional analytics (only after consent)</h2>
    <p>If you tap “Allow analytics”, IntelFlow loads Google Analytics 4 (G-9JP9G1RWRY) and Google Tag Manager (GTM-MFCTF4LX), which may set cookies or identifiers to measure visits, approximate location, device/browser category, referral source and product interactions. Choosing “Essential only” blocks these scripts. You can change your choice by clearing site storage or contacting us.</p>
    <h2>Notifications</h2>
    <p>If you enable device notifications, a browser push subscription is stored on your device and in IntelFlow’s database to deliver the Daily 7 reminder you requested. Disabling notifications removes the subscription.</p>
    <h2>Third-party sites</h2>
    <p>When you open a publisher link or the in-app reader handoff, the publisher’s site may set its own cookies under its own policy. IntelFlow does not control them.</p>
    <h2>How to clear or control storage</h2>
    <p>Use your browser or device settings to clear site data and cookies, block third-party storage or enable tracking protection. In the app, “Reset hidden stories”, “Sign out” or “Delete account” remove or reset relevant local data. See the <a href="/privacy">privacy policy</a> and <a href="/delete-account">account deletion page</a> for details.</p>
    <p>Related: <a href="/privacy">Privacy policy</a> · <a href="/terms">Terms of use</a> · <a href="/disclosure">News &amp; summary disclosure</a></p>
  </LegalLayout>;
}
