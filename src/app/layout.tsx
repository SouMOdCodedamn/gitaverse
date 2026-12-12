import type { Metadata } from "next";
import "@fontsource-variable/noto-sans";
import "@fontsource-variable/noto-sans/standard-italic.css";
import "@fontsource-variable/noto-sans-devanagari";
import "./globals.css";
import { ServiceWorker } from "@/components/ServiceWorker";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: { default: "GītāVerse · Bhagavad-gītā As It Is", template: "%s · GītāVerse" },
  icons: {
    icon: [
      { url: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/favicon-32.png`, sizes: "32x32", type: "image/png" },
      { url: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/favicon-48.png`, sizes: "48x48", type: "image/png" },
    ],
    apple: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/apple-touch-icon.png`,
  },
  manifest: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/manifest.webmanifest`,
  appleWebApp: { capable: true, title: "GītāVerse", statusBarStyle: "black-translucent" },
  // Demo for review: keep it out of search engines until BBT approves a public release.
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  description: "Read Bhagavad-gītā As It Is by His Divine Grace A.C. Bhaktivedanta Swami Prabhupāda, verse by verse. Demo.",
};

export const viewport = { themeColor: "#09081a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        <main>{children}</main>
        <ServiceWorker />
        <SiteFooter />
      </body>
    </html>
  );
}
