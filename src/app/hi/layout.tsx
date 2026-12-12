import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "गीतावर्स · भगवद्गीता यथारूप", template: "%s · गीतावर्स" },
  description: "कृष्णकृपामूर्ति श्री श्रीमद् ए.सी. भक्तिवेदान्त स्वामी प्रभुपाद की भगवद्गीता यथारूप, श्लोक-दर-श्लोक। डेमो।",
};

export default function HindiLayout({ children }: { children: React.ReactNode }) {
  return children;
}
