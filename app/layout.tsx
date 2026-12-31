import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./redesign.css";
import AnalyticsConsent from "./analytics-consent";
import ServiceWorkerRegister from "./service-worker-register";
import ErrorReporter from "./error-reporter";

export const metadata: Metadata = {
  metadataBase: new URL("https://intelflow.in"),
  title: { default: "IntelFlow — India’s Intelligent Daily Briefing", template: "%s · IntelFlow" },
  description: "A calmer, more useful daily briefing for people who want to understand what is happening — from big news to culture, technology and conversation.",
  manifest: "/site.webmanifest",
  applicationName: "IntelFlow",
  alternates: { canonical: "/" },
  keywords: ["India news", "daily news", "news explainers", "technology", "culture", "daily briefing", "IntelFlow"],
  authors: [{ name: "IntelFlow" }],
  creator: "IntelFlow",
  publisher: "Swarnim Capital",
  category: "news",
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "IntelFlow",
    title: "IntelFlow — India’s Intelligent Daily Briefing",
    description: "Know what people are talking about — and why it matters — in five calmer minutes.",
    url: "/",
    images: [{ url: "/og-intelflow.jpg", width: 1200, height: 630, alt: "IntelFlow — Know what matters" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "IntelFlow — India’s Intelligent Daily Briefing",
    description: "Know what people are talking about — and why it matters — in five calmer minutes.",
    images: ["/og-intelflow.jpg"],
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.svg",
    apple: "/icons/icon-180.png",
  },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "IntelFlow" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#071012",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const structuredData = { "@context": "https://schema.org", "@type": "NewsMediaOrganization", name: "IntelFlow", url: "https://intelflow.in", logo: "https://intelflow.in/favicon.svg", parentOrganization: { "@type": "Organization", name: "Swarnim Capital" }, contactPoint: { "@type": "ContactPoint", email: "hello@swarnimcapital.com", contactType: "customer support", areaServed: "IN" } };
  return <html lang="en-IN"><head><link rel="preload" href="/fonts/inter-latin-var.woff2" as="font" type="font/woff2" crossOrigin="anonymous" /><link rel="preload" href="/fonts/newsreader-latin-var.woff2" as="font" type="font/woff2" crossOrigin="anonymous" /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} /></head><body>{children}<AnalyticsConsent /><ServiceWorkerRegister /><ErrorReporter /></body></html>;
}
