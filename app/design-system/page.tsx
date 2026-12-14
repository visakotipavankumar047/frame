import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { BrandIcon, Logo, brand } from "@/components/frame/brand";
import { CinematicReveal } from "@/components/frame/cinematic-reveal";
import { Badge, Button, Input, MovieCard } from "@/components/frame/ui";
import { ComponentActions, WatchlistButton } from "./interactive";

export const metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
};

const sections = [
  ["colour", "Colour"],
  ["type", "Typography"],
  ["marks", "Brand marks"],
  ["interface", "Components"],
  ["layout", "Layout"],
] as const;

const brandColours = [
  ["Obsidian", "background", "#0C0C0E", "Application background"],
  ["Electric Lime", "accent", "#E5FF55", "Actions and active states"],
  ["Ivory", "foreground", "#F3F1E9", "Text and headings"],
  ["Graphite", "surface", "#18181C", "Cards and panels"],
  ["Silver", "secondary", "#929298", "Supporting text"],
];

const interfaceColours = [
  ["Elevated", "surface-raised", "#222226"],
  ["Hover", "surface-hover", "#29292E"],
  ["Primary border", "border", "#2C2C32"],
  ["Secondary border", "border-strong", "#3A3A42"],
  ["Muted", "muted", "#74747E"],
  ["Disabled", "surface-disabled", "#242428"],
  ["Overlay", "overlay", "Black / 65%"],
  ["Accent hover", "accent-hover", "#D6EF46"],
  ["On accent", "on-accent", "#0C0C0E"],
  ["Selection", "selection", "#E5FF55"],
  ["On selection", "on-selection", "#0C0C0E"],
];

const semanticColours = [
  ["Success", "success", "#4ADE80"],
  ["Error", "error", "#F87171"],
  ["Warning", "warning", "#FBBF24"],
  ["Information", "information", "#60A5FA"],
];

const typeScale = [
  ["Display XL", "80–144 px", "font-editorial text-display-xl", "A wider frame"],
  ["Display Large", "64–96 px", "font-editorial text-display-lg italic", "After the signal"],
  ["Display Medium", "48–64 px", "font-editorial text-display-md", "The midnight programme"],
  ["Heading 1", "40–56 px", "text-heading-1", "Your next favourite film"],
  ["Heading 2", "32–40 px", "text-heading-2", "The weekend watchlist"],
  ["Heading 3", "24–32 px", "text-heading-3", "New on FRAME"],
  ["Heading 4", "20–24 px", "text-heading-4", "More like this"],
  ["Body Large", "18 px", "text-body-lg", "Every film starts somewhere."],
  ["Body Default", "16 px", "text-body", "Save the films you want to come back to."],
  ["Body Small", "14 px", "text-body-sm", "Find a film that fits the night."],
  ["Caption", "12 px", "text-caption", "Available to stream"],
  ["Eyebrow", "11 px", "text-eyebrow uppercase", "From the programme"],
  ["Utility", "12 px", "font-mono text-caption", "2026 / 108 MIN"],
];

const spacing = [[1, 4], [2, 8], [3, 12], [4, 16], [5, 20], [6, 24], [8, 32], [10, 40], [12, 48], [16, 64], [20, 80], [24, 96], [30, 120], [40, 160]];
const corners = [["xs", "4"], ["sm", "6"], ["md", "8"], ["lg", "12"], ["xl", "16"], ["cinema", "20"], ["pill", "9999"]];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="border-t border-border py-12 md:py-16">
      <h2 id={`${id}-heading`} className="mb-8 text-heading-2">{title}</h2>
      {children}
    </section>
  );
}

function SwatchRow({ colours }: { colours: string[][] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 xl:grid-cols-4">
      {colours.map(([name, token, value]) => (
        <li key={token} className="flex min-w-0 items-center gap-3">
          <span className="size-9 shrink-0 rounded-sm border border-border-strong" style={{ background: `var(--${token})` }} />
          <div className="min-w-0">
            <p className="text-body-sm font-medium">{name}</p>
            <p className="font-mono text-caption text-secondary">{value}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function DesignSystemPage() {
  if (process.env.NODE_ENV !== "development") notFound();

  return (
    <div className="frame-container">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-border py-3">
        <Link href="/" className="inline-flex min-h-11 items-center" aria-label="FRAME home"><Logo compact /></Link>
        <nav aria-label="Design system sections" className="grid grid-cols-3 gap-x-5 sm:flex sm:flex-wrap md:gap-x-8">
          {sections.map(([id, name]) => <a key={id} href={`#${id}`} className="frame-nav-link">{name}</a>)}
        </nav>
      </header>

      <main>
        <section aria-labelledby="design-system-heading" className="grid items-center gap-8 py-12 md:grid-cols-[0.95fr_1.05fr] md:gap-9 md:py-16 xl:py-20">
          <CinematicReveal>
            <div className="min-w-0">
              <p data-reveal className="mb-5 flex items-center gap-3 text-eyebrow uppercase text-secondary">
                <span aria-hidden className="h-px w-6 bg-accent" /> FRAME / Design system
              </p>
              <h1 id="design-system-heading" data-reveal className="font-editorial text-display-xl">
                Cinema, <em className="font-normal">curated</em> for you.
              </h1>
              <p data-reveal className="mt-6 max-w-[36ch] text-body text-secondary">
                The visual language behind FRAME, from its wordmark to the smallest interface detail.
              </p>
            </div>
            <figure data-reveal className="min-w-0">
              <div className="relative aspect-video overflow-hidden rounded-cinema bg-raised">
                <Image src="/design-system/after-the-signal.jpg" alt="A lone figure on a volcanic shore beneath a rust-orange sun" fill unoptimized preload sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
              </div>
              <figcaption className="mt-3 flex flex-wrap justify-between gap-x-3 font-mono text-caption text-secondary">
                <span>After the Signal</span>
                <span>Fictional film still</span>
              </figcaption>
            </figure>
          </CinematicReveal>
        </section>

        <Section id="colour" title="Colour">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {brandColours.map(([name, token, value, use]) => (
              <li key={token} className="overflow-hidden rounded-lg border border-border-strong">
                <div className="h-24 md:h-32" style={{ background: `var(--${token})` }} />
                <div className="border-t border-border bg-surface p-3 md:p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <p className="text-body-sm font-semibold">{name}</p>
                    <p className="font-mono text-caption text-secondary">{value}</p>
                  </div>
                  <p className="mt-1 text-caption text-secondary">{use}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-10 grid gap-8 lg:grid-cols-[2fr_1fr]">
            <div>
              <h3 className="mb-4 text-heading-4">Interface palette</h3>
              <SwatchRow colours={interfaceColours} />
            </div>
            <div>
              <h3 className="mb-4 text-heading-4">Semantic colours</h3>
              <SwatchRow colours={semanticColours} />
            </div>
          </div>
        </Section>

        <Section id="type" title="Typography">
          <p className="mb-6 max-w-[65ch] text-body text-secondary">
            Instrument Serif gives editorial headlines their voice. Geist handles navigation and reading. Geist Mono marks years, runtimes and statistics.
          </p>
          <dl className="border-b border-border">
            {typeScale.map(([label, size, className, sample]) => (
              <div key={label} className="grid min-w-0 gap-2 border-t border-border py-5 md:grid-cols-[10rem_1fr] md:items-center md:gap-8">
                <dt className="flex flex-wrap items-center gap-x-3 md:block">
                  <p className="text-body-sm font-medium">{label}</p>
                  <p className="font-mono text-caption text-secondary">{size}</p>
                </dt>
                <dd className={`min-w-0 wrap-break-word ${className}`}>{sample}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section id="marks" title="Brand marks">
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {(["dark", "light", "mono", "compact", "icon"] as const).map((variant) => (
              <li key={variant} className="min-w-0 overflow-hidden rounded-lg border border-border-strong bg-surface">
                <div className={`grid min-h-28 place-items-center p-3 ${variant === "light" ? "bg-foreground text-background" : "bg-raised"}`}>
                  {variant === "icon" ? <BrandIcon /> : <Logo variant={variant === "compact" ? "dark" : variant} compact={variant === "compact"} />}
                </div>
                <p className="border-t border-border px-3 py-2 text-caption capitalize text-secondary">{variant === "icon" ? "App icon" : variant}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="interface" title="Components">
          <div className="grid gap-8 md:grid-cols-2">
            <div className="space-y-6 rounded-cinema border border-border bg-surface p-5 md:p-6">
              <h3 className="text-heading-4">Actions</h3>
              <ComponentActions />
              <div className="flex flex-wrap gap-3">
                <a className="frame-button" data-variant="ghost" href="#film-cards">See movie cards</a>
                <Button disabled>Unavailable</Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge>Drama</Badge><Badge tone="accent">98% match</Badge><Badge tone="success">Available</Badge>
                <Badge tone="error">Offline</Badge><Badge tone="warning">Leaving soon</Badge><Badge tone="information">New release</Badge>
              </div>
            </div>
            <div className="space-y-4 rounded-cinema border border-border bg-surface p-5 md:p-6">
              <h3 className="text-heading-4">Inputs</h3>
              <div className="grid gap-2">
                <label htmlFor="sample-search" className="text-body-sm font-medium">Search films</label>
                <Input id="sample-search" type="search" placeholder="Title, director or genre" />
              </div>
              <div className="grid gap-2">
                <label htmlFor="sample-year" className="text-body-sm font-medium">Release year</label>
                <Input id="sample-year" inputMode="numeric" defaultValue="20" aria-invalid="true" aria-describedby="year-help" readOnly />
                <p id="year-help" className="text-caption text-error">Enter a four-digit year.</p>
              </div>
              <div className="grid gap-2">
                <label htmlFor="sample-disabled" className="text-body-sm font-medium">Region</label>
                <Input id="sample-disabled" placeholder="Unavailable" disabled />
              </div>
            </div>
          </div>

          <div id="film-cards" className="mt-12">
            <h3 className="mb-5 text-heading-3">Movie cards</h3>
            <div className="grid items-start gap-6 sm:grid-cols-[1fr_1.8fr] lg:grid-cols-[1fr_2.7fr]">
              <MovieCard title="The Blue Hour" year="2025" description="Poster · 2:3" image={{ src: "/design-system/the-blue-hour.jpg", alt: "A lone figure outside a rain-soaked cinema", sizes: "(min-width: 768px) 25vw, 100vw" }} action={<WatchlistButton title="The Blue Hour" />} />
              <MovieCard title="After the Signal" year="2026" description="Backdrop · 16:9" ratio="backdrop" image={{ src: "/design-system/after-the-signal.jpg", alt: "A lone figure on a volcanic shore beneath a rust-orange sun", sizes: "(min-width: 768px) 60vw, 100vw" }} action={<WatchlistButton title="After the Signal" />} />
            </div>
          </div>
        </Section>

        <Section id="layout" title="Spacing and radius">
          <div className="grid gap-10 md:grid-cols-2">
            <div>
              <h3 className="text-heading-4">Spacing scale</h3>
              <p className="my-3 text-body-sm text-secondary">Page gutters: 20 px mobile, 32 px tablet, 64 px desktop.</p>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                {spacing.map(([step, px]) => (
                  <div key={step} className="grid min-w-0 gap-1">
                    <dt className="font-mono text-caption text-secondary">{px} px</dt>
                    <dd className="h-2 max-w-full bg-border-strong" style={{ width: `var(--space-${step})` }} />
                  </div>
                ))}
              </dl>
            </div>
            <div>
              <h3 className="mb-4 text-heading-4">Radius scale</h3>
              <ul className="grid grid-cols-3 gap-3 lg:grid-cols-4">
                {corners.map(([name, px]) => (
                  <li key={name} className="grid gap-2">
                    <div className="aspect-square max-w-20 border border-control-border bg-raised" style={{ borderRadius: `var(--corner-${name})` }} />
                    <p className="font-mono text-caption text-secondary">{px} px</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Section>
      </main>
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-border py-6">
        <Link href="/" className="inline-flex min-h-11 items-center" aria-label="FRAME home"><Logo compact /></Link>
        <p className="text-body-sm text-secondary">{brand.tagline}</p>
      </footer>
    </div>
  );
}
