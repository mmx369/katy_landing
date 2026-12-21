import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import Script from "next/script";

import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { MotionProvider } from "@/components/motion/motion-provider";
import { commonContent } from "@/data/common";
import { contactInfo } from "@/data/contact";
import { navigationItems, RESEARCH_SOLUTIONS_HREF } from "@/data/navigation";
import { pageContent } from "@/data/pages";
import { solutionSections } from "@/data/solutions";
import { getLocale } from "@/lib/get-locale";
import { localeMeta, locales } from "@/lib/i18n";
import { buildMetadata, localeUrl, siteUrl } from "@/lib/seo";
import "../globals.css";

const gaId = process.env.NEXT_PUBLIC_GA_ID?.trim();
const MAIN_CONTENT_ID = "main-content";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "cyrillic"],
});

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const { site } = pageContent[locale];

  return buildMetadata({ title: site.title, description: site.description, locale });
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();

  // Only the direction titles reach the client, not the whole research catalogue.
  const navItems = navigationItems[locale].map((item) =>
    item.href === RESEARCH_SOLUTIONS_HREF
      ? {
          ...item,
          submenu: solutionSections[locale].map((section) => ({
            label: section.title,
            href: `${RESEARCH_SOLUTIONS_HREF}#${section.id}`,
          })),
        }
      : item
  );

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "Decode Research",
        url: siteUrl,
        logo: `${siteUrl}/logo-decode-full.png`,
        email: contactInfo.email,
        telephone: contactInfo.phone,
      },
      {
        "@type": "WebSite",
        name: "Decode Research",
        url: localeUrl("/", locale),
        inLanguage: localeMeta[locale].hrefLang,
      },
    ],
  };

  return (
    <html lang={localeMeta[locale].htmlLang} className={`${manrope.variable} h-full antialiased`}>
      <body className="min-h-full bg-[var(--color-surface)] text-[var(--color-midnight)]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replaceAll("<", "\\u003c") }}
        />
        <a
          href={`#${MAIN_CONTENT_ID}`}
          className="sr-only rounded-full bg-white text-sm font-semibold text-[var(--color-accent-indigo)] shadow-[0_10px_30px_rgba(30,40,80,0.16)] focus:not-sr-only focus:px-4 focus:py-2 focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:outline-2 focus:outline-offset-2 focus:outline-[var(--color-focus)]"
        >
          {commonContent[locale].header.skipToContent}
        </a>
        <MotionProvider>
          <div className="relative min-h-screen overflow-x-clip">
            <Header locale={locale} items={navItems} labels={commonContent[locale].header} />
            <main id={MAIN_CONTENT_ID} tabIndex={-1} className="focus:outline-none">
              {children}
            </main>
            <Footer locale={locale} />
          </div>
        </MotionProvider>
        {gaId && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} />
            <Script id="google-analytics">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(gaId)});`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
