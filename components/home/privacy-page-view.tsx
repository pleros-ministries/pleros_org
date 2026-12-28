import Link from "next/link";

import {
  privacyPageHero,
  privacyPageSections,
} from "../../lib/privacy-page-content";
import { HomepageCommunitySection } from "./homepage-community-section";
import { HomepageFooter } from "./homepage-footer";
import { HomepageNav } from "./homepage-nav";
import { PublicSitePageShell } from "./public-site-page-shell";

export function PrivacyPageView() {
  return (
    <PublicSitePageShell>
      <HomepageNav />

      <section className="bg-[#d2f1ff] px-[1.25rem] pb-[1.9rem] pt-[7rem] md:px-8 md:pb-10 md:pt-[8.5rem] xl:px-10 xl:pb-12">
        <div className="max-w-[24rem] md:max-w-[34rem]">
          <p className="site-hero-eyebrow text-[0.7rem] text-[var(--color-brand-blue)]">
            {privacyPageHero.eyebrow}
          </p>
          <h1 className="site-hero-heading mt-2 text-[2.55rem] text-[var(--color-text-strong)] md:text-[3.2rem] xl:text-[3.9rem]">
            {privacyPageHero.title}
          </h1>
          <p className="site-hero-intro mt-2.5 text-[var(--color-brand-blue)]">
            {privacyPageHero.description}
          </p>
          <p className="mt-3 text-[0.8125rem] leading-[1.4] text-[var(--color-brand-blue)]">
            Effective {privacyPageHero.effectiveDate}
          </p>
        </div>
      </section>

      <section className="bg-white px-5 pb-[4.75rem] pt-[2.75rem] md:px-8 md:pb-20 md:pt-10 xl:px-10">
        <div className="mx-auto grid max-w-[44rem] gap-7 md:gap-8">
          {privacyPageSections.map((section) => (
            <section
              key={section.id}
              className="grid gap-2.5 border-b border-[var(--color-line)] pb-7 last:border-b-0 last:pb-0 md:gap-3"
            >
              <h2 className="font-(family-name:--font-sen) text-[1.45rem] font-semibold leading-[1.15] tracking-[-0.035em] text-[var(--color-brand-blue)] md:text-[1.65rem]">
                {section.title}
              </h2>
              {section.paragraphs.map((paragraph) => (
                <p
                  key={paragraph}
                  className="text-[0.9375rem] leading-[1.6] tracking-[-0.02em] text-[var(--color-text-strong)] md:text-[1.0625rem]"
                >
                  {paragraph}
                </p>
              ))}
              {section.bullets ? (
                <ul className="grid list-disc gap-1.5 pl-5 text-[0.9375rem] leading-[1.55] tracking-[-0.02em] text-[var(--color-text-strong)] marker:text-[var(--color-brand-blue)] md:text-[1.0625rem]">
                  {section.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              ) : null}
              {section.links?.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="w-fit text-[0.9375rem] font-medium text-[var(--color-brand-blue)] underline decoration-[var(--color-brand-blue)]/35 underline-offset-4 transition-opacity hover:opacity-80 md:text-[1rem]"
                >
                  {link.label}
                </Link>
              ))}
            </section>
          ))}
        </div>
      </section>

      <HomepageCommunitySection />
      <HomepageFooter />
    </PublicSitePageShell>
  );
}
