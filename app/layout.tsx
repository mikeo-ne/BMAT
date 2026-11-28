import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, KEYWORDS, ORG_NAME, SITE_NAME, SITE_URL, jsonLd, siteJsonLd } from "@/lib/seo";
import { SiteBackdrop } from "@/components/site/SiteBackdrop";
import { Analytics } from "@vercel/analytics/next";

const verification: Metadata["verification"] = {
  // Google Search Console ownership tag (public by design; env var overrides it).
  google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "yPHIT70HVuSpPPbGfq0EqU-26bDYaOM64qo4Ave26GI",
  // Bing Webmaster Tools ownership tag (public by design; env var overrides it).
  other: { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION || "8E8D38943AC38D0197BA11A6F446FCEB" },
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: DEFAULT_TITLE, template: "%s · East Sound" },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: KEYWORDS,
  authors: [{ name: ORG_NAME }],
  creator: ORG_NAME,
  publisher: ORG_NAME,
  category: "music",
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    locale: "en_UG",
  },
  twitter: { card: "summary_large_image", title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  formatDetection: { telephone: false },
  verification,
};

export const viewport: Viewport = { themeColor: "#020617", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen font-sans">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(siteJsonLd()) }} />
        <SiteBackdrop />
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
