import type { Metadata } from "next";
import "@fontsource-variable/noto-sans";
import "@fontsource-variable/noto-sans/standard-italic.css";
import "@fontsource-variable/noto-sans-devanagari";
import "./globals.css";
import { ServiceWorker } from "@/components/ServiceWorker";
import { SiteHeader } from "@/components/SiteHeader";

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
        <footer className="site-footer">
          <p className="offering">
            <span className="offering-mark" aria-hidden="true">❀</span>
            Offered with love and gratitude at the lotus feet of His Divine Grace A.C. Bhaktivedanta Swami Śrīla Prabhupāda,
            Founder-Ācārya of the International Society for Krishna Consciousness.
          </p>
          <p>
            Every verse, translation and purport here is from his <i>Bhagavad-gītā As It Is</i> (original 1972 edition), received through{" "}
            <a href="https://vedabase.cc/bg/" rel="noopener">
              vedabase.cc
            </a>{" "}
            and kept exactly as he gave it. May this small service help sincere souls come closer to Śrī Kṛṣṇa.
          </p>
        </footer>
      </body>
    </html>
  );
}
