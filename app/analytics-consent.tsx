"use client";

import { useEffect, useState } from "react";

const GA_ID = "G-9JP9G1RWRY";
const GTM_ID = "GTM-MFCTF4LX";
const storageKey = "intelflow:analytics-consent";

type Choice = "granted" | "denied" | null;

function injectScript(id: string, src: string) {
  if (document.getElementById(id)) return;
  const script = document.createElement("script");
  script.id = id;
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
}

function loadAnalytics() {
  injectScript("intelflow-ga", `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`);
  if (!document.getElementById("intelflow-ga-config")) {
    const config = document.createElement("script");
    config.id = "intelflow-ga-config";
    config.text = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`;
    document.head.appendChild(config);
  }
  injectScript("intelflow-gtm", `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`);
}

export default function AnalyticsConsent() {
  const [choice, setChoice] = useState<Choice>(null);

  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved === "granted") { setChoice("granted"); loadAnalytics(); }
    else if (saved === "denied") setChoice("denied");
  }, []);

  function choose(next: "granted" | "denied") {
    try { localStorage.setItem(storageKey, next); } catch { /* storage can be unavailable */ }
    setChoice(next);
    if (next === "granted") loadAnalytics();
  }

  if (choice !== null) return null;

  return <aside className="analytics-consent" aria-label="Analytics choice">
    <p><strong>Your choice on analytics.</strong> IntelFlow can load Google Analytics and Tag Manager to count visits and improve the briefing. No analytics scripts load before you choose.</p>
    <div>
      <button type="button" onClick={() => choose("granted")}>Allow analytics</button>
      <button type="button" className="secondary" onClick={() => choose("denied")}>Essential only</button>
    </div>
  </aside>;
}
