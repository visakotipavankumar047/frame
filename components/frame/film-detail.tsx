"use client";

import { regionOptions } from "@/lib/region";
import { saveRegionPreference, useRegionPreference } from "./region-preference";
import { ClerkProvider, UserButton } from "@clerk/nextjs";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState, type FormEvent, type PointerEvent } from "react";
import { opinionLimit, type FilmDetail as FilmDetailData, type FilmEntry, type Library } from "@/lib/films";
import { clerkAppearance } from "./clerk-appearance";
import { Badge, Button } from "./ui";
import styles from "./film-detail.module.css";

gsap.registerPlugin(ScrollTrigger);

const signedOut: Library = { signedIn: false, entries: [] };

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function CraftCard({
  name,
  role,
  src,
}: {
  name: string;
  role: string;
  src: string | null;
}) {
  const card = useRef<HTMLElement>(null);

  function onMove(event: PointerEvent<HTMLElement>) {
    const el = card.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    el.style.setProperty("--cx", `${px * 100}%`);
    el.style.setProperty("--cy", `${py * 100}%`);
    gsap.to(el, {
      rotateY: (px - 0.5) * 12,
      rotateX: (0.5 - py) * 12,
      y: -4,
      duration: 0.3,
      ease: "power2.out",
      overwrite: "auto",
    });
  }

  function onLeave() {
    const el = card.current;
    if (!el) return;
    gsap.to(el, { rotateX: 0, rotateY: 0, y: 0, duration: 0.5, ease: "power3.out", overwrite: "auto" });
  }

  return (
    <div className={styles.personPerspective}>
      <article
        ref={card}
        className={styles.personCard}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
      >
        <div className={styles.portrait}>
          {src ? (
            <Image src={src} alt={name} fill unoptimized sizes="200px" />
          ) : (
            <span className={styles.initials} aria-hidden="true">{initialsOf(name)}</span>
          )}
        </div>
        <div className={styles.personMeta}>
          <h3 className={styles.personName}>{name}</h3>
          <p className={styles.personRole}>{role}</p>
        </div>
      </article>
    </div>
  );
}

export function FilmDetail({ id }: { id: string }) {
  const [film, setFilm] = useState<FilmDetailData | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const region = useRegionPreference();
  const [library, setLibrary] = useState<Library>(signedOut);
  const [activeDept, setActiveDept] = useState<string>("All");
  const [rating, setRating] = useState(0);
  const [opinion, setOpinion] = useState("");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const hero = useRef<HTMLElement>(null);
  const poster = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const pageScope = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const query = region ? `?region=${encodeURIComponent(region)}` : "";
    Promise.all([
      fetch(`/api/films/${encodeURIComponent(id)}${query}`, { signal: controller.signal }).then(async (r) => {
        if (!r.ok) throw new Error("Not found");
        return (await r.json()) as { film: FilmDetailData };
      }),
      fetch("/api/library", { signal: controller.signal })
        .then(async (r) => (r.ok ? ((await r.json()) as Library) : signedOut))
        .catch(() => signedOut),
    ])
      .then(([filmData, libData]) => {
        setFilm(filmData.film);
        setLibrary(libData);
        const existing = libData.entries.find((e) => e.filmId === filmData.film.id);
        if (existing) {
          setRating(existing.rating ?? 0);
          setOpinion(existing.opinion ?? "");
        }
        setStatus("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("error");
      });
    return () => controller.abort();
  }, [id, region]);

  useEffect(() => {
    if (status !== "ready" || !pageScope.current) return;
    const media = gsap.matchMedia(pageScope);
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from("[data-detail-reveal]", {
        opacity: 0,
        y: 18,
        duration: 0.65,
        stagger: 0.06,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });
      if (backdrop.current && hero.current) {
        gsap.to(backdrop.current, {
          yPercent: 14,
          ease: "none",
          scrollTrigger: {
            trigger: hero.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      }
    });
    return () => media.revert();
  }, [status]);

  function onHeroMove(event: PointerEvent<HTMLElement>) {
    const el = hero.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    el.style.setProperty("--mx", `${px * 100}%`);
    el.style.setProperty("--my", `${py * 100}%`);

    const x = px - 0.5;
    const y = py - 0.5;
    gsap.to(el, { rotateY: x * 3, rotateX: -y * 3, duration: 0.5, ease: "power2.out", overwrite: "auto" });
    if (poster.current) {
      gsap.to(poster.current, { rotateY: x * 10, rotateX: -y * 10, duration: 0.45, ease: "power2.out", overwrite: "auto" });
    }
    if (backdrop.current) {
      gsap.to(backdrop.current, { x: -x * 24, duration: 0.6, ease: "power2.out", overwrite: "auto" });
    }
  }

  function onHeroLeave() {
    if (hero.current) gsap.to(hero.current, { rotateX: 0, rotateY: 0, duration: 0.7, ease: "power3.out", overwrite: "auto" });
    if (poster.current) gsap.to(poster.current, { rotateX: 0, rotateY: 0, duration: 0.7, ease: "power3.out", overwrite: "auto" });
    if (backdrop.current) gsap.to(backdrop.current, { x: 0, duration: 0.7, ease: "power3.out", overwrite: "auto" });
  }

  async function save(change: { saved: boolean } | { rating: number; opinion: string }) {
    if (!film || pending) return;
    setPending(true);
    setNotice("");
    try {
      const response = await fetch("/api/library", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filmId: film.id, ...change }),
      });
      if (!response.ok) throw new Error("Couldn’t save your change.");
      const updated = (await response.json()) as FilmEntry;
      setLibrary((current) => ({
        ...current,
        entries: [...current.entries.filter((item) => item.filmId !== updated.filmId), updated],
      }));
      setNotice("saved" in change
        ? (change.saved ? `Added ${film.title} to your library.` : `Removed ${film.title} from your library.`)
        : `Saved your rating for ${film.title}.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Couldn’t save your change.");
    } finally {
      setPending(false);
    }
  }

  function submitOpinion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (rating > 0) void save({ rating, opinion });
  }

  const saved = Boolean(film && library.entries.find((e) => e.filmId === film.id)?.saved);
  const departmentKeys = film ? Object.keys(film.crewByDepartment) : [];
  const departments = ["All", ...departmentKeys];
  const visibleCrew = film
    ? activeDept === "All"
      ? Object.values(film.crewByDepartment).flat()
      : (film.crewByDepartment[activeDept] ?? [])
    : [];

  return (
    <>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <Link href="/" className={styles.backLink}>
            <span className={styles.flipArrow} aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </span>
            <span>Back to films</span>
          </Link>
          <Suspense fallback={<span className="size-8 rounded-full bg-raised" aria-hidden="true" />}>
            <ClerkProvider
              appearance={clerkAppearance}
              signInUrl="/sign-in"
              signUpUrl="/sign-up"
              signInFallbackRedirectUrl={`/films/${id}`}
              signUpFallbackRedirectUrl={`/films/${id}`}
              afterSignOutUrl="/"
            >
              {library.signedIn ? (
                <UserButton userProfileMode="navigation" userProfileUrl="/account" />
              ) : (
                <Link href={`/sign-in?redirect_url=${encodeURIComponent(`/films/${id}`)}`} prefetch={false} className="frame-button" data-variant="primary">
                  Log in
                </Link>
              )}
            </ClerkProvider>
          </Suspense>
        </div>
      </header>

      <main ref={pageScope} id="main-content" className={styles.main}>
        {status === "loading" ? (
          <p className={styles.empty} role="status">Loading film details…</p>
        ) : status === "error" || !film ? (
          <div className={styles.empty}>
            <p>We couldn’t load this film right now.</p>
            <Link href="/" className="frame-button mt-4" data-variant="secondary">Return home</Link>
          </div>
        ) : (
          <>
            <div className={styles.heroStage}>
              <section
                ref={hero}
                className={styles.hero}
                aria-labelledby="film-detail-title"
                onPointerMove={onHeroMove}
                onPointerLeave={onHeroLeave}
              >
                <div ref={backdrop} className={styles.backdrop} aria-hidden="true">
                  <Image src={film.backdropUrl ?? film.posterUrl} alt="" fill priority unoptimized className={styles.backdropImg} />
                </div>
                <div className={styles.heroGlow} aria-hidden="true" />
                <div className={styles.scrim} aria-hidden="true" />
                <div className={styles.heroGrid}>
                  <div className={styles.posterWrap}>
                    <motion.div
                      ref={poster}
                      className={styles.posterFrame}
                      initial={{ opacity: 0, y: 24, scale: 0.94 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <Image src={film.posterUrl} alt={film.title} fill unoptimized sizes="280px" className={styles.posterImg} />
                      <div className={styles.posterSheen} aria-hidden="true" />
                    </motion.div>
                  </div>

                  <div className={styles.info}>
                    <h1 id="film-detail-title" data-detail-reveal className={styles.title}>{film.title}</h1>
                    {film.tagline && <p data-detail-reveal className={styles.tagline}>{film.tagline}</p>}
                    <p data-detail-reveal className={styles.meta}>
                      <span>{film.year}</span>
                      {film.runtime ? <span>{film.runtime} min</span> : null}
                      {film.language ? <span>{film.language.toUpperCase()}</span> : null}
                      {film.voteAverage ? <span>TMDB {film.voteAverage}/10</span> : null}
                    </p>
                    <div data-detail-reveal className={styles.genres}>
                      {film.genres.map((g) => <Badge key={g} tone="neutral">{g}</Badge>)}
                    </div>
                    {film.directors.length > 0 && (
                      <p data-detail-reveal className={styles.directorLine}>
                        Directed by <strong>{film.directors.map((d) => d.name).join(", ")}</strong>
                      </p>
                    )}
                    <p data-detail-reveal className={styles.overview}>{film.overview}</p>
                    <div data-detail-reveal className={styles.actions}>
                      {library.signedIn ? (
                        <Button variant={saved ? "primary" : "secondary"} disabled={pending} onClick={() => void save({ saved: !saved })}>
                          {saved ? "In My Library" : "Add to Library"}
                        </Button>
                      ) : (
                        <Link href={`/sign-in?redirect_url=${encodeURIComponent(`/films/${film.id}`)}`} prefetch={false} className="frame-button" data-variant="primary">
                          Log in to save &amp; rate
                        </Link>
                      )}
                      {notice && <span className="text-body-sm text-secondary" role="status">{notice}</span>}
                    </div>
                  </div>
                </div>
              </section>
            </div>

            <section className={styles.section} aria-labelledby="watch-heading">
              <div className={styles.sectionHead}>
                <div>
                  <h2 id="watch-heading" className="text-heading-2">Where to watch</h2>
                  <p className="mt-1 text-body-sm text-secondary">Theatrical &amp; OTT availability for your region.</p>
                </div>
                <label className={styles.regionWrap}>
                  <span className="sr-only">Select region</span>
                  <select
                    className={`frame-input ${styles.regionSelect}`}
                    value={region || film.availability.region}
                    onChange={(event) => saveRegionPreference(event.target.value)}
                  >
                    {regionOptions.map(({ code, name }) => (
                      <option key={code} value={code}>{name}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className={styles.watchGrid}>
                <div className={styles.watchCard}>
                  <p className={styles.watchLabel}>Theater</p>
                  <p className={styles.watchStatus}>{film.availability.theaterStatus}</p>
                </div>
                <div className={styles.watchCard}>
                  <p className={styles.watchLabel}>OTT · {film.availability.region}</p>
                  <p className={styles.watchStatus}>{film.availability.ottStatus}</p>
                  {film.availability.ottAvailable ? (
                    <div className={styles.providerList}>
                      {film.availability.providers.map((provider) => (
                        <span key={`${provider.type}-${provider.id}`} className={styles.providerChip}>
                          {provider.logoUrl && (
                            <Image src={provider.logoUrl} alt="" width={24} height={24} unoptimized className={styles.providerLogo} />
                          )}
                          <span>{provider.name}</span>
                          <span className={styles.providerType}>{provider.type}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className={styles.unavailableNote}>{film.availability.unavailableMessage}</p>
                  )}
                </div>
              </div>
            </section>

            {library.signedIn && (
              <section className={styles.section} aria-labelledby="your-review-heading">
                <div className={styles.sectionHead}>
                  <h2 id="your-review-heading" className="text-heading-2">Your rating</h2>
                </div>
                <form onSubmit={submitOpinion} className={styles.reviewPanel}>
                  <div className={styles.stars}>
                    {[1, 2, 3, 4, 5].map((value) => (
                      <label key={value} className={styles.star} data-filled={value <= rating}>
                        <input
                          type="radio"
                          className="sr-only"
                          name="rating"
                          value={value}
                          checked={rating === value}
                          onChange={() => setRating(value)}
                          aria-label={`${value} out of 5`}
                        />
                        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />
                        </svg>
                      </label>
                    ))}
                  </div>
                  <textarea
                    className="frame-input min-h-24 resize-y py-2"
                    maxLength={opinionLimit}
                    value={opinion}
                    onChange={(event) => setOpinion(event.target.value)}
                    placeholder="What stayed with you?"
                    aria-label="Your opinion"
                  />
                  <Button type="submit" disabled={!rating || pending} className="w-fit">Save rating</Button>
                </form>
              </section>
            )}

            <section className={styles.section} aria-labelledby="cast-heading">
              <div className={styles.sectionHead}>
                <h2 id="cast-heading" className="text-heading-2">Cast</h2>
                <span className="font-mono text-caption text-secondary">{film.cast.length} billed</span>
              </div>
              {film.cast.length ? (
                <div className={styles.peopleGrid}>
                  {film.cast.map((person) => (
                    <CraftCard key={person.id} name={person.name} role={person.character} src={person.profileUrl} />
                  ))}
                </div>
              ) : (
                <p className={styles.empty}>No cast credits available.</p>
              )}
            </section>

            <section className={styles.section} aria-labelledby="crew-heading">
              <div className={styles.sectionHead}>
                <h2 id="crew-heading" className="text-heading-2">Crew &amp; Crafts</h2>
                <span className="font-mono text-caption text-secondary">
                  {departmentKeys.length} departments · {visibleCrew.length} credits
                </span>
              </div>
              <div className={styles.deptTabs} role="tablist" aria-label="Filter crew by department">
                {departments.map((dept) => {
                  const active = activeDept === dept;
                  return (
                    <button
                      key={dept}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={styles.deptTab}
                      data-active={active || undefined}
                      onClick={() => setActiveDept(dept)}
                    >
                      {active && (
                        <motion.span
                          layoutId="dept-pill"
                          className={styles.deptPill}
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                          aria-hidden="true"
                        />
                      )}
                      <span className={styles.deptLabel}>{dept}</span>
                    </button>
                  );
                })}
              </div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeDept}
                  className={styles.peopleGrid}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                >
                  {visibleCrew.map((person) => (
                    <CraftCard
                      key={`${person.department}-${person.id}`}
                      name={person.name}
                      role={person.job}
                      src={person.profileUrl}
                    />
                  ))}
                </motion.div>
              </AnimatePresence>
            </section>
          </>
        )}
      </main>
    </>
  );
}
