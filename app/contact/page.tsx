import type { Metadata } from "next";
import { LegalLayout } from "../legal-layout";
import { ContactForm } from "./contact-form";
import { readAppConfig } from "../../lib/app-config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact us",
  alternates: { canonical: "/contact" },
};

export default async function Contact() {
  const { contact } = await readAppConfig();
  const email = contact.email;
  const website = contact.website.replace(/^https?:\/\//i, "");
  return <LegalLayout kicker="CONTACT US" title="Contact us">
    <p className="contact-highlight">IntelFlow is operated by Swarnim Capital. Email us at <a href={`mailto:${email}`}>{email}</a> for product questions, privacy requests, corrections or accessibility feedback. {contact.responseTime}</p>
    <p className="contact-highlight"><strong>Website:</strong> <a href={contact.website}>{website}</a> · <strong>Email:</strong> <a href={`mailto:${email}`}>{email}</a>{contact.phone ? <> · <strong>Phone:</strong> <a href={`tel:${contact.phone.replace(/\s+/g, "")}`}>{contact.phone}</a></> : null}</p>
    <h2>General support</h2><p>For product questions, privacy requests, corrections or accessibility feedback, email <a href={`mailto:${email}`}>{email}</a>.</p>
    <ContactForm contactEmail={email} />
    <h2>Grievance Officer</h2><p>Dinesh Mokariya<br />Email: <a href="mailto:dinesh@mokariya.com">dinesh@mokariya.com</a><br />Address: 537, Florence Excellence, Vasna Bhayli, Vadodara, Gujarat 391410, India.</p>
    <p>We aim to acknowledge actionable complaints within 7 days and resolve them within 30 days. See also the <a href="/privacy">privacy policy</a>, <a href="/terms">terms of use</a>, <a href="/cookies">cookie notice</a> and <a href="/delete-account">account deletion page</a>.</p>
    <h2>Copyright or content complaint</h2><p>Please provide the IntelFlow URL, original publication URL, description of the concern, your contact information and—where relevant—evidence that you are authorised to act for the rights-holder. We may request additional information needed to assess the complaint.</p>
    <h2>Response process</h2><p>IntelFlow will acknowledge actionable complaints and review them under applicable Indian law and platform obligations. Material may be temporarily restricted during review. Urgent safety or court-related requests should be clearly identified in the subject line.</p>
    <h2>Operator</h2><p>IntelFlow is operated by Swarnim Capital, a sole proprietorship of Dinesh Kanji Mokariya. This formal identity is provided for legal and regulatory purposes.</p>
  </LegalLayout>;
}
