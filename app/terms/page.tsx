import type { Metadata } from "next";
import { LegalLayout } from "../legal-layout";

export const metadata: Metadata = {
  title: "Terms of use",
  alternates: { canonical: "/terms" },
};

export default function Terms() {
  return <LegalLayout kicker="LEGAL" title="Terms of use">
    <p className="legal-callout">IntelFlow is an automated news discovery and summarisation product. It is not a newspaper, investment adviser, medical provider or legal adviser.</p>
    <h2>Service</h2><p>IntelFlow organises links and short automated briefs from third-party publishers and can create expiring, co-branded context pages that direct readers to the original source. IntelFlow does not reproduce the full publisher article. Availability, sources and features may change. The original publisher remains responsible for its reporting, and users should consult the original article before relying on important information.</p>
    <h2>Acceptable use</h2><p>You may use IntelFlow for lawful, personal information discovery. You must not interfere with the service, attempt unauthorised access, automate abusive requests, evade technical restrictions, misrepresent affiliation, or use the service to violate another party’s rights.</p>
    <h2>No professional advice</h2><p>Financial and market coverage is general news, not a recommendation, research report, solicitation or personalised investment advice. Health, legal and other specialist coverage is informational only. Seek an appropriately qualified professional before acting.</p>
    <h2>Accounts and sharing</h2><p>Users must provide accurate account information and may use a profile name, title and image only where they have the right to do so. A story image is a personal sharing format, not an endorsement from IntelFlow or the original publisher. Users are responsible for what they share and must not impersonate others or use the service for harassment, misinformation or unlawful content.</p>
    <h2>Hosted share pages</h2><p>An expiring IntelFlow share page may include a sharer’s name, ARN, EUIN, business phone, disclaimer and a client note. The note is written by the sharer, is not verified by IntelFlow, and must not misattribute a claim to a publisher. IntelFlow may revoke a page or remove material that breaches these terms. Publisher attribution is derived from the validated source link.</p>
    <h2>Age requirement</h2><p>You must be at least 13 years old to use IntelFlow. If you are under the age required to consent to online services where you live, use IntelFlow only with the permission of a parent or guardian.</p>
    <h2>Third-party content and links</h2><p>Headlines, images, excerpts and links may originate from third parties. Their own terms and privacy practices apply when you visit them. Inclusion does not imply endorsement. IntelFlow may remove, correct, suppress or relabel material when a source, rights-holder or user raises a credible concern.</p>
    <h2>Automated summaries</h2><p>Briefs may omit context or contain errors due to source changes or automated processing. IntelFlow does not guarantee completeness, accuracy, neutrality, timeliness or uninterrupted availability. Important claims should be checked against the linked publication and other reliable sources.</p>
    <h2>Liability</h2><p>To the maximum extent permitted by applicable law, the service is provided on an “as available” basis without implied warranties. Swarnim Capital will not be responsible for indirect or consequential losses arising solely from reliance on automated briefs or third-party material. Nothing in these terms excludes liability that cannot lawfully be excluded.</p>
    <h2>Governing law</h2><p>These terms are governed by the laws of India. Subject to applicable consumer law and mandatory dispute forums, courts with jurisdiction in Vadodara, Gujarat will have jurisdiction.</p>
  </LegalLayout>;
}
