"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { PageHero } from "@/components/sections/page-hero";
import { Button } from "@/components/ui/button";
import { SectionContainer } from "@/components/ui/section-container";
import { errorPageContent } from "@/data/error-page";
import { getPathnameLocale, localizePath } from "@/lib/i18n";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const locale = getPathnameLocale(usePathname());
  const content = errorPageContent[locale];

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <PageHero
        eyebrow={content.eyebrow}
        title={content.heroTitle}
        description={content.heroDescription}
      />
      <section className="pb-12 sm:pb-20">
        <SectionContainer>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button onClick={retry} className="w-full text-center sm:w-auto">
              {content.retryLabel}
            </Button>
            <Button
              href={localizePath("/", locale)}
              variant="secondary"
              className="w-full text-center sm:w-auto"
            >
              {content.homeLabel}
            </Button>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
