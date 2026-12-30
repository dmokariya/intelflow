import type { Metadata } from "next";
import { LegalLayout } from "../legal-layout";

export const metadata: Metadata = {
  title: "News & summary disclosure",
  alternates: { canonical: "/disclosure" },
};

export default function Disclosure() {
  return <LegalLayout kicker="EDITORIAL TRANSPARENCY" title="News & summary disclosure">
    <p className="legal-callout">IntelFlow does not claim ownership of third-party reporting. Every production brief identifies and links to its original publisher. IntelFlow is a product of Swarnim Capital and has no affiliation with the publishers it links to.</p>
    <h2>How stories are selected</h2><p>IntelFlow collects permitted RSS/Atom metadata from verified public feeds (regulators, business press, world news, science, sport and culture). It cleans feed chrome, assigns topic tags and source roles, identifies closely related coverage with title/entity/number similarity and ranks stories using recency, India relevance, selected interests, source tier and diversity caps. No payment is accepted for ranking or inclusion.</p>
    <h2>How briefs are produced</h2><p>IntelFlow does not rewrite the publisher’s description. It cleans the feed’s own description, trims it at a complete sentence or clause inside a 68-word limit and labels it “Publisher excerpt”. For some trusted publishers, our server fetches the article page to show a short extracted excerpt labelled “From the article” with its extraction method; no generative AI model writes the brief.</p>
    <h2>Ask IntelFlow</h2><p>Ask IntelFlow is extractive and source-grounded: answers are sentences taken from the publisher excerpt or the extracted article text and linked back to the source. If the available text does not answer the question, it says so and suggests opening the original article. It is not financial, legal or medical advice.</p>
    <h2>Coverage and clustering</h2><p>“Covered by N reports” means N clustered reports, not necessarily N distinct publishers. Cluster links lead to the contributing publishers. Reporting may be incomplete or change over time; the linked original is authoritative.</p>
    <h2>Images and copyright</h2><p>Publisher images are displayed from feed metadata where available and are replaced with a neutral IntelFlow placeholder when missing. Rights remain with their respective owners. Rights-holders may request correction or removal through the <a href="/contact">support &amp; grievance page</a> with the relevant URL and evidence of ownership.</p>
    <h2>Corrections</h2><p>IntelFlow may update a brief when a publisher corrects its article, when later reporting materially changes the story, or when an automated result is misleading. Affected material may be temporarily removed while a complaint is reviewed.</p>
    <h2>Source neutrality</h2><p>Inclusion is not endorsement. IntelFlow aims to avoid rewarding sensational headlines and to expose users to multiple relevant sources. Official regulator links are marked “Official”. No ranking system is perfectly neutral, and feedback about systematic errors is welcome.</p>
    <h2>No paid AI rewriting</h2><p>IntelFlow does not use a paid generative-AI service to write news summaries, invent “why it matters” analysis or fabricate stories, dates, confidence scores or source names. Device read-aloud uses your device’s speech synthesis on the quoted excerpt.</p>
    <p>Related: <a href="/privacy">Privacy policy</a> · <a href="/terms">Terms of use</a> · <a href="/cookies">Cookie &amp; local storage notice</a> · <a href="/contact">Support &amp; grievance</a></p>
  </LegalLayout>;
}
