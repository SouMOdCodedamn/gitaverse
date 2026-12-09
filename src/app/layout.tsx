import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "GītāVerse · Bhagavad-gītā As It Is", template: "%s · GītāVerse" },
  icons: { icon: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/favicon.svg` },
  description: "Read Bhagavad-gītā As It Is by His Divine Grace A.C. Bhaktivedanta Swami Prabhupāda, verse by verse. Demo.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <Link href="/" className="brand">
            GītāVerse
          </Link>
          <span className="demo-tag">demo</span>
        </header>
        <main>{children}</main>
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
