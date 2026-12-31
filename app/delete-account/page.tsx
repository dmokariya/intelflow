import type { Metadata } from "next";
import Link from "next/link";
import { LegalLayout } from "../legal-layout";
import { readAppConfig } from "../../lib/app-config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Delete your account",
  description: "How to delete your IntelFlow account and associated data.",
  alternates: { canonical: "/delete-account" },
};

export default async function DeleteAccount() {
  const { contact } = await readAppConfig();
  const email = contact.email;
  return <LegalLayout kicker="PRIVACY" title="Delete your account">
    <p className="legal-callout">You can delete your IntelFlow account from inside the app, or request deletion by email if you can no longer open the app.</p>
    <h2>Delete from inside the app</h2>
    <ol>
      <li>Open IntelFlow and sign in with the Google account you used.</li>
      <li>Open the account menu from your avatar in the top bar, then choose <strong>Personal details</strong>.</li>
      <li>Choose <strong>Delete account</strong> and confirm.</li>
    </ol>
    <p>Deleting your account removes your saved stories, clears your name, title, photo and interests, and disconnects your account from analytics events. A record of the Google account identifier is retained in a deactivated state to prevent accidental re-creation and for security. Signing in again starts a fresh blank profile. Guest preferences stored only on your device can be cleared by clearing the app or browser storage.</p>
    <h2>Request deletion by email</h2>
    <p>If you cannot open the app, email <a href={`mailto:${email}?subject=IntelFlow%20account%20deletion%20request`}>{email}</a> from the Google account address you used, with the subject “IntelFlow account deletion request”. We may ask you to verify control of the account before deleting it. Requests are normally completed within 30 days.</p>
    <h2>What is not deleted</h2>
    <p>Share links you created expire on their own or can be revoked from the device that created them; they are not linked to your account. Aggregated analytics that no longer identify you may be retained.</p>
    <p>Read the full <Link href="/privacy">privacy policy</Link> for details on what IntelFlow stores and why.</p>
  </LegalLayout>;
}
