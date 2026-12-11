import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource-variable/noto-sans";
import "@fontsource-variable/noto-sans/standard-italic.css";
import "@fontsource-variable/noto-sans-devanagari";
import "./globals.css";
import { ServiceWorker } from "@/components/ServiceWorker";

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
  description: "Read Bhagavad-gītā As It Is by His Divine Grace A.C. Bhaktivedanta Swami Prabhupāda, verse by verse. Demo.",
};

export const viewport = { themeColor: "#09081a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <span className="owner" title="Product owner: Srila Prabhupada's ISKCON Vadodara">
            {/* eslint-disable-next-line @next/next/no-img-element -- static export, image is already sized */}
            <img src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/iskcon-vadodara.png`} alt="Srila Prabhupada's ISKCON Vadodara" width={396} height={132} />
          </span>
          <Link href="/" className="brand">
            {/* eslint-disable-next-line @next/next/no-img-element -- static export, image is already sized */}
            <img src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/gitaverse-mark.png`} alt="" width={132} height={132} className="brand-mark" />
            GītāVerse
          </Link>
          <span className="demo-tag">demo</span>
          <nav className="site-nav" aria-label="Main">
            <Link href="/">Read</Link>
            <Link href="/cosmos/">Cosmos</Link>
            <Link href="/ask/">Ask</Link>
            <Link href="/search/">Search</Link>
            <Link href="/bookmarks/">Saved</Link>
          </nav>
        </header>
        <main>{children}</main>
        <ServiceWorker />
        <footer className="site-footer">
          <p>
            Bhagavad-gītā As It Is by His Divine Grace A.C. Bhaktivedanta Swami Prabhupāda, original 1972 edition. Text from{" "}
            <a href="https://vedabase.cc/bg/" rel="noopener">
              vedabase.cc
            </a>
            , used with permission for this demo and shown unaltered.
          </p>
        </footer>
      </body>
    </html>
  );
}
