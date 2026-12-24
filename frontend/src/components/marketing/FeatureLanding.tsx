import Link from "next/link";
import { ArrowRight, Check, ChevronDown, Star } from "lucide-react";
import { DevPilotLogo } from "@/components/brand/DevPilotLogo";

export interface FeatureFaqItem {
  q: string;
  a: string;
}

export interface FeatureHighlight {
  title: string;
  description: string;
}

export interface FeatureLandingProps {
  slug: string;
  eyebrow: string;
  headline: string;
  highlightWord: string;
  headlineAfter?: string;
  subheadline: string;
  appHref: string;
  appCtaLabel: string;
  imageSrc: string;
  imageAlt: string;
  highlights: FeatureHighlight[];
  steps: Array<{ num: string; title: string; body: string }>;
  contrastTypical: string;
  contrastDevPilot: string;
  faqs: FeatureFaqItem[];
  relatedLinks: Array<{ href: string; label: string; desc: string }>;
}

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  "https://www.devpilotai.app";

export function FeatureLanding({
  slug,
  eyebrow,
  headline,
  highlightWord,
  headlineAfter,
  subheadline,
  appHref,
  appCtaLabel,
  imageSrc,
  imageAlt,
  highlights,
  steps,
  contrastTypical,
  contrastDevPilot,
  faqs,
  relatedLinks,
}: FeatureLandingProps) {
  const canonicalUrl = `${SITE_URL}/features/${slug}`;

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "DevPilot AI", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: `${headline} ${highlightWord}`.trim(), item: canonicalUrl },
    ],
  };

  return (
    <div className="min-h-[100dvh] bg-canvas text-ink-primary">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5" aria-label="DevPilot AI Home">
            <DevPilotLogo variant="dark" size="sm" />
          </Link>
          <nav className="flex items-center gap-5" aria-label="Feature navigation">
            <Link
              href="/features/resume-analyzer"
              className="hidden text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary md:inline"
            >
              Resume
            </Link>
            <Link
              href="/features/github-analyzer"
              className="hidden text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary md:inline"
            >
              GitHub
            </Link>
            <Link
              href="/features/leetcode-analyzer"
              className="hidden text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary md:inline"
            >
              LeetCode
            </Link>
            <Link
              href="/features/mock-interview"
              className="hidden text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary md:inline"
            >
              Interview
            </Link>
            <a
              href="https://github.com/UdeepChowdary/DevPilot_AI"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary sm:inline-flex"
            >
              <Star className="h-3.5 w-3.5 text-coral" />
              GitHub
            </a>
            <Link
              href={appHref}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-control bg-[#FAFAFA] px-4 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#E4E4E7]"
            >
              Open Tool
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </nav>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-[1200px] px-5 py-12 sm:px-8 lg:py-16">
        {/* Hero */}
        <section className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-coral">
              {eyebrow}
            </div>
            <h1 className="mt-3 font-display text-3xl font-bold leading-[1.08] tracking-[-0.03em] text-ink-primary sm:text-5xl">
              {headline} <span className="text-coral">{highlightWord}</span>
              {headlineAfter ? ` ${headlineAfter}` : ""}
            </h1>
            <p className="mt-4 max-w-[56ch] text-base leading-relaxed text-ink-secondary">
              {subheadline}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={appHref}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-control bg-[#FAFAFA] px-6 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#E4E4E7]"
              >
                {appCtaLabel}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="https://github.com/UdeepChowdary/DevPilot_AI"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-control border border-line-strong bg-surface px-5 text-sm font-medium text-ink-primary transition-colors hover:border-coral/50"
              >
                <Star className="h-4 w-4 text-coral" />
                Open Source (MIT)
              </a>
            </div>
            <p className="mt-3 font-mono text-[11px] text-ink-subtle">
              Free · No signup required for Demo Mode · Zero mandatory API keys
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-panel border border-line-strong bg-surface shadow-console">
              <img
                src={imageSrc}
                alt={imageAlt}
                width={1440}
                height={900}
                className="block h-auto w-full"
              />
            </div>
          </div>
        </section>

        {/* Honest Contrast */}
        <section className="mt-16 grid grid-cols-1 gap-4 rounded-panel border border-line bg-surface p-6 sm:grid-cols-2 sm:p-8">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-subtle">
              What typical tools do
            </div>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">{contrastTypical}</p>
          </div>
          <div className="border-t border-line pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-coral">
              What DevPilot AI does
            </div>
            <p className="mt-2 text-sm leading-relaxed text-ink-primary">{contrastDevPilot}</p>
          </div>
        </section>

        {/* Capabilities Grid */}
        <section className="mt-16">
          <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink-primary sm:text-3xl">
            Key Capabilities
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {highlights.map((item) => (
              <div
                key={item.title}
                className="rounded-panel border border-line bg-surface p-5"
              >
                <div className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-coral" />
                  <div>
                    <h3 className="font-display text-sm font-semibold text-ink-primary">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                      {item.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section className="mt-16">
          <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink-primary sm:text-3xl">
            How It Works
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {steps.map((s) => (
              <div key={s.num} className="rounded-panel border border-line bg-sidebar p-5">
                <div className="font-mono text-xs text-coral">{s.num}</div>
                <h3 className="mt-2 font-display text-base font-semibold text-ink-primary">
                  {s.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="mt-16 border-t border-line pt-12">
          <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink-primary sm:text-3xl">
            Frequently Asked Questions
          </h2>
          <div className="mt-6 divide-y divide-line border-y border-line">
            {faqs.map((item, idx) => (
              <details key={item.q} className="group py-4" open={idx === 0}>
                <summary className="flex cursor-pointer items-center justify-between gap-4 font-display text-sm font-semibold text-ink-primary hover:text-coral sm:text-base">
                  <span>{item.q}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-ink-subtle transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-2.5 max-w-[70ch] text-sm leading-relaxed text-ink-secondary">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Related Tools */}
        <section className="mt-16">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-subtle">
            Explore More DevPilot AI Tools
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {relatedLinks.map((rel) => (
              <Link
                key={rel.href}
                href={rel.href}
                className="group rounded-panel border border-line bg-surface p-5 transition-colors hover:border-coral/50"
              >
                <div className="flex items-center justify-between font-display text-sm font-semibold text-ink-primary group-hover:text-coral">
                  <span>{rel.label}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{rel.desc}</p>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-sidebar">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-5 py-8 text-xs text-ink-subtle sm:px-8">
          <Link href="/" className="flex items-center gap-2">
            <DevPilotLogo variant="dark" size="sm" />
          </Link>
          <div className="flex flex-wrap items-center gap-5 font-mono text-[11px]">
            <Link href="/features/resume-analyzer" className="hover:text-coral">Resume Analyzer</Link>
            <Link href="/features/github-analyzer" className="hover:text-coral">GitHub Analyzer</Link>
            <Link href="/features/leetcode-analyzer" className="hover:text-coral">LeetCode Analyzer</Link>
            <Link href="/features/mock-interview" className="hover:text-coral">Mock Interview</Link>
            <Link href="/app/dashboard" className="hover:text-coral">Dashboard</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
