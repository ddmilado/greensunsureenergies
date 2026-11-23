import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { JsonLd } from "./components/JsonLd";
import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";
import { MobileQuickBar } from "./components/MobileQuickBar";
import { AnalyticsScripts } from "./components/AnalyticsScripts";
import { DeferredChatBot } from "./components/DeferredChatBot";
import { PublicChrome } from "./components/PublicChrome";
import { site } from "./data/site";
import { localBusinessJsonLd, organizationJsonLd, websiteJsonLd } from "./data/jsonLd";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "Green Sunsure Energy",
    template: "%s — Green Sunsure Energy",
  },
  description: site.longDescription,
  applicationName: site.name,
  generator: "Next.js",
  referrer: "origin-when-cross-origin",
  keywords: site.keywords,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  publisher: site.name,
  category: "Solar energy",
  alternates: {
    canonical: "/",
    languages: { "en-NG": "/" },
  },
  formatDetection: { email: false, address: true, telephone: true },
  openGraph: {
    title: "Green Sunsure Energy — Solar Energy Systems in Nigeria",
    description:
      "Dependable solar systems that cut fuel costs, power homes and businesses, and keep support close after installation.",
    url: site.url,
    siteName: site.name,
    images: [
      {
        url: "/hero-2.jpg",
        width: 1400,
        height: 969,
        alt: "Solar panels installed by Green Sunsure Energy",
      },
      {
        url: "/favicon.svg",
        width: 100,
        height: 100,
        alt: "Green Sunsure Energy logo",
      },
    ],
    locale: "en_NG",
    alternateLocale: ["en_US"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Green Sunsure Energy — Solar Energy Systems in Nigeria",
    description:
      "Dependable solar systems for Nigerian homes and businesses. Installation, batteries, maintenance, and support.",
    images: ["/hero-2.jpg"],
    creator: "@greensunsure",
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.png?v=2", sizes: "512x512", type: "image/png" },
      { url: "/favicon.ico?v=2", sizes: "any" },
      { url: "/favicon.svg?v=2", type: "image/svg+xml" },
    ],
    shortcut: "/favicon.ico?v=2",
    apple: { url: "/favicon.png?v=2", sizes: "180x180" },
  },
  manifest: "/site.webmanifest",
  verification: {
    // Add your real Google Search Console / Bing values here after verification.
    google: "",
    other: { me: [site.social.facebook, site.social.instagram, site.social.twitter] },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-NG" className={`${geistSans.variable} ${geistMono.variable} h-full scroll-smooth antialiased`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                if (localStorage.theme === 'dark') {
                  document.documentElement.classList.add('dark')
                } else {
                  document.documentElement.classList.remove('dark')
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body className="min-h-full bg-[var(--paper)] text-[var(--ink-950)]">
        <JsonLd data={[organizationJsonLd(), localBusinessJsonLd(), websiteJsonLd()]} />
        <PublicChrome
          header={<SiteHeader />}
          footer={<SiteFooter />}
          quickBar={<MobileQuickBar />}
        >
          {children}
        </PublicChrome>
        <AnalyticsScripts />
        <DeferredChatBot />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
