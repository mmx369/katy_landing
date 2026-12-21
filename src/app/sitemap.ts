import type { MetadataRoute } from "next";

import { locales } from "@/lib/i18n";
import { buildLanguageAlternates, localeUrl } from "@/lib/seo";

const routes = [
  "/",
  "/research-solutions",
  "/marketplaces",
  "/knowledge-base",
  "/contacts",
  "/request",
  "/privacy",
  "/personal-data-consent",
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.flatMap((route) => {
    const languages = buildLanguageAlternates(route);

    return locales.map((locale) => ({
      url: localeUrl(route, locale),
      alternates: { languages },
    }));
  });
}
