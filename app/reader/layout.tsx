import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Original article",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  alternates: { canonical: "/reader" },
};

export default function ReaderLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
