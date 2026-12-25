import { Analytics } from "@vercel/analytics/next";

import { FirstTouchTracker } from "@/components/analytics/FirstTouchTracker";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";

export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <FirstTouchTracker />
      <Header />
      {children}
      <Footer />
      <Analytics />
    </>
  );
}
