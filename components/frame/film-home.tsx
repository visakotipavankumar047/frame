"use client";

import { ClerkProvider, UserButton } from "@clerk/nextjs";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type FormEvent, type PointerEvent, type ReactNode } from "react";
import { filmHref, formatReleaseMonth, opinionLimit, type Film, type FilmEntry, type Library, type ReleaseChannel, type ReleaseFilm } from "@/lib/films";
import { regionName } from "@/lib/region";
import { RegionPicker } from "./region-picker";
import { useRegionPreference } from "./region-preference";
import { useBrowseMotion } from "./browse-motion";
import { clerkAppearance } from "./clerk-appearance";
import { Button, Input, MovieCard } from "./ui";
import styles from "./film-home.module.css";
import explore from "./explore.module.css";

type CatalogPayload = {
  spotlights: Film[];
  releases: ReleaseFilm[];
  popular: Film[];
  discover: Film[];
};

const categories = ["All films", "Science Fiction", "Drama", "Thriller", "Comedy", "Action"];
const languages = [
  { code: "", label: "All languages" },
  { code: "en", label: "English" },
  { code: "hi", label: "Hindi" },
  { code: "te", label: "Telugu" },
  { code: "ta", label: "Tamil" },
  { code: "ko", label: "Korean" },
  { code: "ja", label: "Japanese" },
  { code: "fr", label: "French" },
  { code: "es", label: "Spanish" },
];
const releaseChannels: ("All" | ReleaseChannel)[] = ["All", "Theater", "OTT"];
const signedOut: Library = { signedIn: false, entries: [] };
const emptyCatalog: CatalogPayload = { spotlights: [], releases: [], popular: [], discover: [] };
const fallbackExploreFeature = { id: 693134, title: "Dune: Part Two", year: "2024" };

gsap.registerPlugin(ScrollTrigger);

function loginUrl(anchor = "") {
  return `/sign-in?redirect_url=${encodeURIComponent(`/${anchor}`)}`;
}

function Icon({ name }: { name: "arrow" | "bookmark" | "check" | "close" | "search" | "star" }) {
  const shapes = {
    arrow: "M5 12h14m-6-6 6 6-6 6",
    bookmark: "M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4-6 4Z",
    check: "m5 12 4 4L19 6",
    close: "m6 6 12 12M18 6 6 18",
    search: "m20 20-4-4m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z",
    star: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z",
  };
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={shapes[name]} /></svg>;
}

function FilmRail({ label, children }: { label: string; children: ReactNode }) {
  const [railEdge, setRailEdge] = useState({ prev: false, next: true });
  const prevBtn = useRef<HTMLButtonElement>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);
  const rail = useRef<HTMLDivElement>(null);

  function syncRailEdge() {
    const el = rail.current;
    if (!el) return;
    setRailEdge({
      prev: el.scrollLeft > 4,
      next: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  }

  function scrollRail(direction: -1 | 1) {
    const el = rail.current;
    if (!el) return;
    const distance = Math.max(240, Math.round(el.clientWidth * 0.75)) * direction;
    const target = Math.max(0, Math.min(el.scrollWidth - el.clientWidth, el.scrollLeft + distance));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.to(el, {
      scrollLeft: target,
      duration: reduced ? 0 : 0.55,
      ease: "power3.out",
      overwrite: true,
      onUpdate: syncRailEdge,
      onComplete: syncRailEdge,
    });
  }

  useEffect(() => {
    syncRailEdge();
    window.addEventListener("resize", syncRailEdge);
    return () => window.removeEventListener("resize", syncRailEdge);
  }, [children]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduced ? 0 : 0.22;
    if (prevBtn.current) {
      gsap.to(prevBtn.current, { autoAlpha: railEdge.prev ? 1 : 0, scale: railEdge.prev ? 1 : 0.9, duration, ease: "power2.out" });
    }
    if (nextBtn.current) {
      gsap.to(nextBtn.current, { autoAlpha: railEdge.next ? 1 : 0, scale: railEdge.next ? 1 : 0.9, duration, ease: "power2.out" });
    }
  }, [railEdge.prev, railEdge.next]);

  return (
    <div className={styles.railWrap} aria-label={label}>
      <Button
        ref={prevBtn}
        variant="secondary"
        className={`${styles.railButton} ${styles.railButtonPrev}`}
        aria-label={`Previous ${label}`}
        disabled={!railEdge.prev}
        onClick={() => scrollRail(-1)}
      >
        <span className={styles.flipArrow}><Icon name="arrow" /></span>
      </Button>
      <div ref={rail} className={styles.filmRail} onScroll={syncRailEdge}>{children}</div>
      <Button
        ref={nextBtn}
        variant="secondary"
        className={`${styles.railButton} ${styles.railButtonNext}`}
        aria-label={`Next ${label}`}
        disabled={!railEdge.next}
        onClick={() => scrollRail(1)}
      >
        <Icon name="arrow" />
      </Button>
    </div>
  );
}

export function FilmHome({ view = "home" }: { view?: "home" | "discover" | "explore" | "library" }) {
  const router = useRouter();
  const [library, setLibrary] = useState<Library>(signedOut);
  const [libraryStatus, setLibraryStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const region = useRegionPreference();
  const regionalView = view === "home" || view === "explore";
  const [catalogResult, setCatalogResult] = useState<{ region: string; data: CatalogPayload | null } | null>(null);
  const currentCatalog = catalogResult?.region === region ? catalogResult : null;
  const catalog = currentCatalog?.data ?? emptyCatalog;
  const catalogStatus = !currentCatalog ? "loading" : currentCatalog.data ? "ready" : "unavailable";
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [savedFilms, setSavedFilms] = useState<Film[]>([]);
  const [searchResults, setSearchResults] = useState<{ key: string; films: Film[] } | null>(null);
  const [filteredFilms, setFilteredFilms] = useState<{ key: string; films: Film[] } | null>(null);
  const [discoverFilms, setDiscoverFilms] = useState<Film[]>([]);
  const [discoverPage, setDiscoverPage] = useState(1);
  const [discoverTotalPages, setDiscoverTotalPages] = useState(1);
  const [discoverStatus, setDiscoverStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [discoverFetching, setDiscoverFetching] = useState(false);
  const [releaseChannel, setReleaseChannel] = useState<"All" | ReleaseChannel>("All");
  const [genre, setGenre] = useState(categories[0]);
  const [language, setLanguage] = useState("");
  const [query, setQuery] = useState("");
  const trimmedQuery = query.trim();
  const exploreFilterKey = `${region}:${genre}:${language}`;
  const searchKey = JSON.stringify([region, trimmedQuery]);
  const [selected, setSelected] = useState<Film | ReleaseFilm | null>(null);
  const [rating, setRating] = useState(0);
  const [opinion, setOpinion] = useState("");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const modal = useRef<HTMLDialogElement>(null);
  const hero = useRef<HTMLElement>(null);
  const heroParallax = useRef<HTMLDivElement>(null);
  const homeScope = useRef<HTMLElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const loginRef = useRef<HTMLAnchorElement>(null);
  const exploreInput = useRef<HTMLInputElement>(null);
  const exploreResults = useRef<HTMLHeadingElement>(null);
  const discoverHeading = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const saveInProgress = useRef(false);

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
    if (heroParallax.current) {
      gsap.to(heroParallax.current, { x: -x * 26, y: -y * 16, duration: 0.6, ease: "power2.out", overwrite: "auto" });
    }
  }

  function onHeroLeave() {
    const el = hero.current;
    if (el) gsap.to(el, { rotateX: 0, rotateY: 0, duration: 0.7, ease: "power3.out", overwrite: "auto" });
    if (heroParallax.current) gsap.to(heroParallax.current, { x: 0, y: 0, duration: 0.7, ease: "power3.out", overwrite: "auto" });
  }

  function onLoginMove(event: PointerEvent<HTMLAnchorElement>) {
    const el = loginRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    const x = (event.clientX - rect.left - rect.width / 2) * 0.22;
    const y = (event.clientY - rect.top - rect.height / 2) * 0.22;
    gsap.to(el, { x, y, duration: 0.25, ease: "power2.out", overwrite: "auto" });
  }

  function onLoginLeave() {
    const el = loginRef.current;
    if (!el) return;
    gsap.to(el, { x: 0, y: 0, duration: 0.45, ease: "elastic.out(1, 0.45)", overwrite: "auto" });
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (view === "explore") {
          exploreInput.current?.focus();
        } else {
          router.push("/explore#explore-search");
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [view, router]);

  useEffect(() => {
    if (view === "explore" && window.location.hash === "#explore-search") {
      exploreInput.current?.focus({ preventScroll: true });
    }
  }, [view]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/library", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Library unavailable");
        setLibrary(await response.json() as Library);
        setLibraryStatus("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setLibraryStatus("unavailable");
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (view !== "home") return;
    const cursorEl = cursorRef.current;
    if (!cursorEl) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const moveX = gsap.quickTo(cursorEl, "x", { duration: 0.28, ease: "power3.out" });
    const moveY = gsap.quickTo(cursorEl, "y", { duration: 0.28, ease: "power3.out" });

    function onPointerMove(e: globalThis.PointerEvent) {
      if (!cursorEl) return;
      cursorEl.style.opacity = "1";
      moveX(e.clientX);
      moveY(e.clientY);
      const target = e.target as HTMLElement | null;
      if (target?.closest(".frame-movie-card")) {
        cursorEl.dataset.mode = "view";
        cursorEl.textContent = "VIEW";
      } else if (target?.closest(`.${styles.hero}`) && !target.closest("a, button")) {
        cursorEl.dataset.mode = "explore";
        cursorEl.textContent = "EXPLORE";
      } else {
        cursorEl.dataset.mode = "";
        cursorEl.textContent = "";
      }
    }

    function onPointerLeave() {
      if (!cursorEl) return;
      cursorEl.style.opacity = "0";
      cursorEl.dataset.mode = "";
      cursorEl.textContent = "";
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [view]);

  useEffect(() => {
    if (view !== "home" || catalogStatus !== "ready" || !homeScope.current) return;
    const media = gsap.matchMedia(homeScope);
    media.add("(prefers-reduced-motion: no-preference)", () => {
      if (heroParallax.current && hero.current) {
        gsap.to(heroParallax.current, {
          yPercent: 12,
          scale: 1.06,
          ease: "none",
          scrollTrigger: {
            trigger: hero.current,
            start: "top top",
            end: "bottom top",
            scrub: 0.8,
          },
        });
      }

      gsap.utils.toArray<HTMLElement>("[data-cinema-section]").forEach((section) => {
        const cards = section.querySelectorAll<HTMLElement>(".frame-movie-card");
        if (!cards.length) return;
        gsap.from(cards, {
          opacity: 0,
          y: 24,
          scale: 0.96,
          duration: 0.7,
          stagger: 0.05,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: section,
            start: "top 86%",
            once: true,
          },
        });
      });
    });
    return () => media.revert();
  }, [view, catalogStatus]);

  useEffect(() => {
    if (view !== "home" && view !== "explore") return;
    const controller = new AbortController();
    const params = new URLSearchParams(region ? { region } : undefined);
    fetch(`/api/films${region ? `?${params}` : ""}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Films unavailable");
        const data = await response.json() as CatalogPayload;
        if (!controller.signal.aborted) {
          setCatalogResult({ region, data });
          setHeroIndex(0);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setCatalogResult({ region, data: null });
      });
    return () => controller.abort();
  }, [view, region]);

  useEffect(() => {
    if (view !== "library" || !library.signedIn) return;
    const ids = library.entries.filter((e) => e.saved).map((e) => e.filmId);
    if (!ids.length) return;
    const controller = new AbortController();
    fetch(`/api/films?ids=${ids.join(",")}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Films unavailable");
        const data = (await response.json()) as { films?: Film[] };
        setSavedFilms(data.films ?? []);
      })
      .catch(() => {
        if (!controller.signal.aborted) setSavedFilms([]);
      });
    return () => controller.abort();
  }, [view, library]);

  useEffect(() => {
    if ((view !== "home" && view !== "explore") || trimmedQuery.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({ q: trimmedQuery });
      if (region) params.set("region", region);
      fetch(`/api/films?${params}`, { signal: controller.signal })
        .then(async (response) => {
          if (!response.ok) throw new Error("Search unavailable");
          const data = (await response.json()) as { films?: Film[] };
          if (!controller.signal.aborted) setSearchResults({ key: searchKey, films: data.films ?? [] });
        })
        .catch(() => {
          if (!controller.signal.aborted) setSearchResults(null);
        });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [view, trimmedQuery, region, searchKey]);

  useEffect(() => {
    const hasFilter = view === "explore" && (genre !== categories[0] || Boolean(language)) && trimmedQuery.length < 2;
    if (!hasFilter) return;
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (region) params.set("region", region);
    if (genre !== categories[0]) params.set("genre", genre);
    if (language) params.set("lang", language);
    fetch(`/api/films?${params.toString()}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Filter unavailable");
        const data = (await response.json()) as { films?: Film[] };
        if (!controller.signal.aborted) setFilteredFilms({ key: exploreFilterKey, films: data.films ?? [] });
      })
      .catch(() => {
        if (!controller.signal.aborted) setFilteredFilms(null);
      });
    return () => controller.abort();
  }, [view, genre, language, region, trimmedQuery.length, exploreFilterKey]);

  useEffect(() => {
    if (view !== "discover") return;
    const controller = new AbortController();
    const params = new URLSearchParams({ discover: "1", sort: "az", page: String(discoverPage) });
    if (genre !== categories[0]) params.set("genre", genre);
    if (language) params.set("lang", language);
    fetch(`/api/films?${params.toString()}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Discover unavailable");
        const data = (await response.json()) as { films?: Film[]; page?: number; totalPages?: number };
        setDiscoverFilms(data.films ?? []);
        setDiscoverTotalPages(data.totalPages ?? 1);
        setDiscoverStatus("ready");
        setDiscoverFetching(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setDiscoverStatus("unavailable");
          setDiscoverFetching(false);
        }
      });
    return () => controller.abort();
  }, [view, genre, language, discoverPage]);

  function goToDiscoverPage(nextPage: number) {
    if (nextPage < 1 || nextPage > discoverTotalPages || nextPage === discoverPage) return;
    setDiscoverFetching(true);
    setDiscoverPage(nextPage);
    discoverHeading.current?.focus({ preventScroll: true });
    if (browseScroll.current) {
      browseScroll.current.resize();
      browseScroll.current.scrollTo(0);
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }

  function pageNumbers(current: number, total: number): (number | "...")[] {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages: (number | "...")[] = [1];
    if (current > 3) pages.push("...");
    for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) {
      pages.push(p);
    }
    if (current < total - 2) pages.push("...");
    pages.push(total);
    return pages;
  }

  const entry = (id: number) => library.entries.find((film) => film.filmId === id);
  const search = trimmedQuery.toLowerCase();
  const matchesSearch = (film: { title: string; year: string; genres?: string[]; channel?: string }) =>
    !search || `${film.title} ${film.year} ${film.genres?.join(" ") ?? ""} ${film.channel ?? ""}`.toLowerCase().includes(search);

  const visibleReleases = catalog.releases.filter((film) =>
    (releaseChannel === "All" || film.channel === releaseChannel) && matchesSearch(film),
  );
  const activeSearchResults = searchResults?.key === searchKey ? searchResults.films : null;
  const activeExploreFilter = view === "explore" && trimmedQuery.length < 2 && (genre !== categories[0] || Boolean(language)) && filteredFilms?.key === exploreFilterKey
    ? filteredFilms.films
    : null;
  const discoverSource = activeSearchResults ?? activeExploreFilter ?? catalog.discover;
  const visibleFilms = discoverSource.filter((film) =>
    (genre === categories[0] || film.genres.includes(genre)) &&
    (!language || view !== "explore" || film.language === language) &&
    (activeSearchResults ? true : matchesSearch(film)),
  );
  const browseView = view === "discover" || view === "explore" ? view : null;
  const browseFilms = view === "discover" ? discoverFilms : visibleFilms;
  const browseScroll = useBrowseMotion(homeScope, modal, browseView, browseFilms.map((film) => film.id).join(","));
  const visibleSaved = savedFilms.filter((film) => entry(film.id)?.saved && matchesSearch(film));

  function openFilm(film: Film | ReleaseFilm) {
    trigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSelected(film);
    setRating(entry(film.id)?.rating ?? 0);
    setOpinion(entry(film.id)?.opinion ?? "");
    setNotice("");
    modal.current?.showModal();
    browseScroll.current?.stop();
  }

  async function save(film: Film | ReleaseFilm, change: { saved: boolean } | { rating: number; opinion: string }) {
    if (saveInProgress.current) return;

    if (!library.signedIn) {
      openFilm(film);
      return;
    }

    saveInProgress.current = true;
    setPending(true);
    setNotice("");
    try {
      const response = await fetch("/api/library", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filmId: film.id, ...change }),
      });
      if (response.status === 401) {
        setLibrary(signedOut);
        throw new Error("Your session ended. Log in again to save your change.");
      }
      if (!response.ok) throw new Error("Couldn’t save your change. Try again.");
      const updated = await response.json() as FilmEntry;
      setLibrary((current) => ({
        ...current,
        entries: [...current.entries.filter((item) => item.filmId !== updated.filmId), updated],
      }));
      setNotice("saved" in change
        ? (change.saved ? `Added ${film.title} to your wishlist.` : `Removed ${film.title} from your wishlist.`)
        : `Saved your rating for ${film.title}.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Couldn’t save your change. Try again.");
    } finally {
      saveInProgress.current = false;
      setPending(false);
    }
  }

  function submitOpinion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selected && rating > 0) void save(selected, { rating, opinion });
  }

  function wishlistButton(film: Film | ReleaseFilm, compact = false) {
    const saved = Boolean(entry(film.id)?.saved);
    return (
      <Button
        variant="secondary"
        className={compact ? styles.saveIcon : styles.heroSave}
        aria-label={`${saved ? "Remove from" : "Add to"} wishlist: ${film.title}`}
        aria-pressed={saved}
        disabled={pending || libraryStatus === "loading"}
        onClick={() => void save(film, { saved: !saved })}
      >
        <Icon name={saved ? "check" : "bookmark"} />
        {!compact && (saved ? "In wishlist" : "Wishlist")}
      </Button>
    );
  }

  function renderFilm(film: Film, subtitle?: string, ratio: "poster" | "backdrop" = "poster") {
    const review = entry(film.id);
    return (
      <MovieCard
        key={`${subtitle ?? "cat"}-${film.id}`}
        title={film.title}
        year={film.year}
        ratio={ratio}
        description={review?.rating ? `Your rating ${review.rating}/5` : (subtitle ?? film.genres[0] ?? "Feature")}
        image={{ src: ratio === "backdrop" ? (film.backdropUrl ?? film.posterUrl) : film.posterUrl, alt: "" }}
        href={filmHref(film)}
        action={wishlistButton(film, true)}
      />
    );
  }

  const spotlights = catalog.spotlights;
  const activeIndex = spotlights.length ? heroIndex % spotlights.length : 0;
  const spotlight = spotlights[activeIndex] ?? null;
  const exploreSpotlight = region ? catalog.spotlights.find((film) => film.backdropUrl) : undefined;
  const exploreFeature = exploreSpotlight ?? fallbackExploreFeature;

  useEffect(() => {
    if (view !== "home" || spotlights.length < 2 || heroPaused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setHeroIndex((current) => (current + 1) % spotlights.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [view, spotlights.length, heroPaused]);

  function stepHero(delta: number) {
    if (!spotlights.length) return;
    setHeroIndex((current) => (current + delta + spotlights.length) % spotlights.length);
  }

  return (
    <>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <span className={styles.headerTitle}>
            {view === "library" ? "My Library" : view === "explore" ? "Explore" : view === "discover" ? "Discover" : "Home"}
          </span>
          <div className={styles.headerActions}>
            {regionalView && <RegionPicker region={region} onOpenChange={(open) => {
              if (open) browseScroll.current?.stop();
              else browseScroll.current?.start();
            }} />}
            <Suspense fallback={<span className={styles.avatarFallback} aria-hidden="true" />}>
              <ClerkProvider
                appearance={clerkAppearance}
                signInUrl="/sign-in"
                signUpUrl="/sign-up"
                signInFallbackRedirectUrl="/"
                signUpFallbackRedirectUrl="/"
                afterSignOutUrl="/"
              >
                {library.signedIn ? (
                  <UserButton userProfileMode="navigation" userProfileUrl="/account" />
                ) : (
                  <motion.span className="inline-flex shrink-0" whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}>
                    <Link
                      ref={loginRef}
                      href={loginUrl(view === "library" ? "library" : view === "explore" ? "explore" : view === "discover" ? "discover" : "")}
                      prefetch={false}
                      className={`frame-button ${styles.loginButton}`}
                      data-variant="primary"
                      onPointerMove={onLoginMove}
                      onPointerLeave={onLoginLeave}
                    >
                      <span className={styles.loginSheen} aria-hidden="true" />
                      <span>Log in</span>
                      <span className={styles.loginArrow} aria-hidden="true"><Icon name="arrow" /></span>
                    </Link>
                  </motion.span>
                )}
              </ClerkProvider>
            </Suspense>
          </div>
        </div>
      </header>

      <main ref={homeScope} id="main-content" className={styles.main}>
        {browseView && <span aria-hidden="true" className={explore.progress} data-browse-progress />}
        {view === "home" && (
          <div ref={cursorRef} className={styles.cinemaCursor} aria-hidden="true" />
        )}
        {view === "home" ? (
          <>
            {spotlight && (
              <div className={styles.heroStage}>
                <section
                  ref={hero}
                  className={styles.hero}
                  aria-roledescription="carousel"
                  aria-label="Featured films"
                  onPointerMove={onHeroMove}
                  onPointerEnter={() => setHeroPaused(true)}
                  onPointerLeave={() => { setHeroPaused(false); onHeroLeave(); }}
                  onFocusCapture={() => setHeroPaused(true)}
                  onBlurCapture={() => setHeroPaused(false)}
                >
                  <div ref={heroParallax} className={styles.heroBackdrop}>
                    <AnimatePresence initial={false} mode="sync">
                      <motion.div
                        key={spotlight.id}
                        className="absolute inset-0"
                        initial={{ opacity: 0, scale: 1.06 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <Image fill priority unoptimized src={spotlight.backdropUrl ?? spotlight.posterUrl} alt="" className={styles.heroImage} />
                      </motion.div>
                    </AnimatePresence>
                  </div>
                  <div className={styles.heroBeam} aria-hidden="true" />
                  <div className={styles.heroGrain} aria-hidden="true" />

                  <div className={styles.heroCopy}>
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={spotlight.id}
                        initial={{ opacity: 0, y: 18, clipPath: "inset(0 0 18% 0)" }}
                        animate={{ opacity: 1, y: 0, clipPath: "inset(0 0 0% 0)" }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <h1 className={styles.heroTitle}>{spotlight.title}</h1>
                        <p className={styles.heroMeta}>
                          <span>{spotlight.year}</span>
                          <span>{spotlight.genres[0]}</span>
                          {spotlight.runtime ? <span>{spotlight.runtime} min</span> : null}
                        </p>
                        <p className={styles.heroSynopsis}>{spotlight.overview}</p>
                        <div className={styles.heroActions}>
                          <Link href={filmHref(spotlight)} className="frame-button" data-variant="primary">
                            Explore film <Icon name="arrow" />
                          </Link>
                          {wishlistButton(spotlight)}
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {spotlights.length > 1 && (
                    <div className={styles.heroControls}>
                      <span className={styles.heroCounter} aria-hidden="true">
                        <strong>{String(activeIndex + 1).padStart(2, "0")}</strong> / {String(spotlights.length).padStart(2, "0")}
                      </span>
                      <div className={styles.heroDots} role="tablist" aria-label="Choose featured film">
                        {spotlights.map((film, index) => {
                          const active = index === activeIndex;
                          return (
                            <button
                              key={film.id}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              aria-label={`Show ${film.title}`}
                              className={styles.heroDot}
                              data-active={active || undefined}
                              onClick={() => setHeroIndex(index)}
                            >
                              {active && !heroPaused && (
                                <motion.span
                                  key={`${film.id}-${activeIndex}`}
                                  className={styles.heroDotFill}
                                  initial={{ scaleX: 0 }}
                                  animate={{ scaleX: 1 }}
                                  transition={{ duration: 6.5, ease: "linear" }}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                      <div className={styles.heroArrows}>
                        <Button variant="secondary" className={styles.heroNavBtn} aria-label="Previous featured film" onClick={() => stepHero(-1)}>
                          <span className={styles.flipArrow}><Icon name="arrow" /></span>
                        </Button>
                        <Button variant="secondary" className={styles.heroNavBtn} aria-label="Next featured film" onClick={() => stepHero(1)}>
                          <Icon name="arrow" />
                        </Button>
                      </div>
                    </div>
                  )}
                </section>
              </div>
            )}

            {catalog.popular.length > 0 && (
              <div className={styles.marqueeBand} aria-label={region ? `Popular titles for ${regionName(region)}` : "Trending titles"}>
                <div className={styles.marqueeTrack}>
                  {[...catalog.popular, ...catalog.popular].map((film, idx) => (
                    <Link key={`${film.id}-${idx}`} href={filmHref(film)} className={styles.marqueeItem}>
                      <span className={styles.marqueeDot} aria-hidden="true" />
                      <span>{film.title}</span>
                      <span className="text-muted">{film.year}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <section data-cinema-section aria-labelledby="releases-heading" className={styles.section}>
              <div className={styles.sectionHeading}>
                <div>
                  <h2 id="releases-heading" className="text-heading-2">New releases this week</h2>
                  <p className="mt-1 text-body-sm text-secondary">
                    {region ? `Theatrical and digital releases in ${regionName(region)}.` : "Fresh in theaters and on OTT."}
                  </p>
                </div>
                <div aria-label="Filter releases by format" role="group" className={styles.filters}>
                  {releaseChannels.map((channel) => (
                    <Button
                      key={channel}
                      variant={releaseChannel === channel ? "primary" : "secondary"}
                      aria-pressed={releaseChannel === channel}
                      className={styles.filter}
                      onClick={() => setReleaseChannel(channel)}
                    >
                      {channel}
                    </Button>
                  ))}
                </div>
              </div>
              {catalogStatus === "loading" ? <p className={styles.empty} role="status">Loading this week’s releases…</p> :
                catalogStatus === "unavailable" ? <p className={styles.empty} role="status">New releases are unavailable right now.</p> :
                visibleReleases.length ? (
                  <FilmRail label="new releases">
                    {visibleReleases.map((film) => {
                      const month = formatReleaseMonth(film.releaseDate);
                      // TMDB can return the original date for a regional rerelease.
                      const label = region
                        ? (film.channel === "Theater" ? "Theatrical release" : "Digital release")
                        : film.channel === "Theater"
                          ? (month ? `In theaters · ${month}` : "Coming soon in theaters")
                          : (month ? `OTT · ${month}` : "Coming soon on OTT");
                      return renderFilm(film, label);
                    })}
                  </FilmRail>
                ) : (
                  <p className={styles.empty} role="status">No releases match this filter.</p>
                )}
            </section>

            <section data-cinema-section aria-labelledby="popular-heading" className={styles.section}>
              <div className={styles.sectionHeading}>
                <div>
                  <h2 id="popular-heading" className="text-heading-2">Popular on FRAME</h2>
                  <p className="mt-1 text-body-sm text-secondary">
                    {region ? `Popular films with releases in ${regionName(region)}.` : "Trending across cinema this week."}
                  </p>
                </div>
              </div>
              {catalogStatus === "loading" ? <p className={styles.empty} role="status">Loading popular films…</p> :
                catalogStatus === "unavailable" ? <p className={styles.empty} role="status">Popular films are unavailable right now.</p> :
                <FilmRail label="popular films">{catalog.popular.map((film) => renderFilm(film))}</FilmRail>}
            </section>

            <section data-cinema-section id="discover" aria-labelledby="discover-heading" className={styles.section}>
              <div className={styles.sectionHeading}>
                <div>
                  <h2 id="discover-heading" className="text-heading-2">Discover films</h2>
                  <p className="mt-1 text-body-sm text-secondary">From sweeping epics to small, unforgettable stories.</p>
                </div>
              </div>
              <div className={styles.exploreFilters}>
                <div aria-label="Filter by genre" role="group" className={styles.filters}>
                  {categories.map((category) => (
                    <Button
                      key={category}
                      variant={genre === category ? "primary" : "secondary"}
                      aria-pressed={genre === category}
                      className={styles.filter}
                      onClick={() => setGenre(category)}
                    >
                      {category === "Science Fiction" ? "Sci-fi" : category}
                    </Button>
                  ))}
                </div>
                <div className={styles.langWrap}>
                  <label htmlFor="explore-language" className="sr-only">Filter by language</label>
                  <select
                    id="explore-language"
                    className={`frame-input ${styles.langSelect}`}
                    value={language}
                    onChange={(event) => setLanguage(event.target.value)}
                  >
                    {languages.map((lang) => (
                      <option key={lang.code || "all"} value={lang.code}>{lang.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              {catalogStatus === "loading" && !activeSearchResults ? <p className={styles.empty} role="status">Loading films…</p> :
                catalogStatus === "unavailable" && !activeSearchResults ? <p className={styles.empty} role="status">Films are unavailable right now.</p> :
                visibleFilms.length ? <div className={styles.filmGrid}>{visibleFilms.map((film) => renderFilm(film))}</div> : (
                  <p className={styles.empty} role="status">No films match. Try another title or genre.</p>
                )}
            </section>
          </>
        ) : view === "discover" ? (
          <section aria-labelledby="discover-page-heading" className={styles.section}>
            <div className={styles.exploreHeader}>
              <div className={explore.indexIntro}>
                <div className={explore.indexLight} data-browse-light aria-hidden="true" />
                <h1 ref={discoverHeading} tabIndex={-1} id="discover-page-heading" className={styles.exploreTitle}>
                  <span className={explore.titleMask}><span data-browse-title>Discover <em>A–Z.</em></span></span>
                </h1>
                <p data-browse-intro className="mt-2 text-body-sm text-secondary">Browse all films alphabetically by genre and language.</p>
              </div>
              <div className={styles.exploreFilters} data-browse-intro>
                <div aria-label="Filter by genre" role="group" className={styles.filters}>
                  {categories.map((category) => (
                    <Button
                      key={category}
                      variant={genre === category ? "primary" : "secondary"}
                      aria-pressed={genre === category}
                      className={styles.filter}
                      onClick={() => { setDiscoverFetching(true); setDiscoverPage(1); setGenre(category); }}
                    >
                      {category === "Science Fiction" ? "Sci-fi" : category}
                    </Button>
                  ))}
                </div>
                <div className={styles.langWrap}>
                  <label htmlFor="discover-language" className="sr-only">Filter by language</label>
                  <select
                    id="discover-language"
                    className={`frame-input ${styles.langSelect}`}
                    value={language}
                    onChange={(event) => { setDiscoverFetching(true); setDiscoverPage(1); setLanguage(event.target.value); }}
                  >
                    {languages.map((lang) => (
                      <option key={lang.code || "all"} value={lang.code}>{lang.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            {discoverStatus === "loading" && !discoverFilms.length ? <p className={styles.empty} role="status">Loading A–Z catalog…</p> :
              discoverStatus === "unavailable" && !discoverFilms.length ? <p className={styles.empty} role="status">Catalog is unavailable right now.</p> :
              discoverFilms.length ? (
                <>
                  <div className={`${styles.filmGrid} ${explore.catalogGrid}`} aria-busy={discoverFetching} data-browse-grid>
                    {[...discoverFilms]
                      .sort((a, b) => a.title.localeCompare(b.title))
                      .map((film) => renderFilm(film))}
                  </div>
                  {discoverTotalPages > 1 && (
                    <nav className={styles.pagination} aria-label="Discover pagination">
                      <Button variant="secondary" disabled={discoverPage <= 1} onClick={() => goToDiscoverPage(discoverPage - 1)}>
                        Previous
                      </Button>
                      <div className={styles.pageList}>
                        {pageNumbers(discoverPage, discoverTotalPages).map((item, idx) =>
                          item === "..." ? (
                            <span key={`ellipsis-${idx}`} className={styles.pageEllipsis} aria-hidden="true">…</span>
                          ) : (
                            <Button
                              key={item}
                              variant={item === discoverPage ? "primary" : "secondary"}
                              aria-current={item === discoverPage ? "page" : undefined}
                              className={styles.pageBtn}
                              onClick={() => goToDiscoverPage(item)}
                            >
                              {item}
                            </Button>
                          ),
                        )}
                      </div>
                      <Button variant="secondary" disabled={discoverPage >= discoverTotalPages} onClick={() => goToDiscoverPage(discoverPage + 1)}>
                        Next
                      </Button>
                    </nav>
                  )}
                </>
              ) : (
                <p className={styles.empty} role="status">No films match this genre and language.</p>
              )}
          </section>
        ) : view === "explore" ? (
          <div className={explore.page}>
            <section aria-labelledby="explore-heading" className={explore.marquee}>
              <div className={explore.screen} data-browse-aperture>
                <Image data-browse-still src={exploreSpotlight?.backdropUrl ?? "/films/spotlight.jpg"} alt="" fill unoptimized loading="eager" fetchPriority="high" sizes="(max-width: 720px) 100vw, 65vw" />
                <Link href={filmHref(exploreFeature)} className={explore.credit} data-film-credit>
                  <span>{exploreFeature.title} <span className={explore.creditYear}>{exploreFeature.year}</span></span>
                  <Icon name="arrow" />
                </Link>
              </div>
              <div className={explore.intro}>
                <h1 id="explore-heading">
                  <span className={explore.titleMask}><span data-browse-title>Find your</span></span>{" "}
                  <em className={explore.titleMask}><span data-browse-title>next film.</span></em>
                </h1>
                <p data-browse-intro>Search by title, or browse by genre and language.</p>
                <form
                  role="search"
                  data-browse-intro
                  className={explore.search}
                  onSubmit={(event) => {
                    event.preventDefault();
                    const heading = exploreResults.current;
                    if (!query.trim()) {
                      exploreInput.current?.focus();
                    } else if (heading && browseScroll.current) {
                      heading.focus({ preventScroll: true });
                      browseScroll.current.resize();
                      browseScroll.current.scrollTo(heading);
                    } else {
                      heading?.focus();
                    }
                  }}
                >
                  <label htmlFor="explore-search" className="sr-only">Search films by title</label>
                  <Icon name="search" />
                  <Input
                    ref={exploreInput}
                    id="explore-search"
                    type="search"
                    placeholder="Search films…"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                  <Button type="submit">Search</Button>
                </form>
              </div>
            </section>

            <section aria-labelledby="explore-results-heading" className={explore.results} data-browse-results>
              <div className={explore.resultsHeading} data-browse-section>
                <h2 ref={exploreResults} id="explore-results-heading" tabIndex={-1}>{search ? "Search results" : "Browse films"}</h2>
                <span className={explore.count} role="status">
                  {(catalogStatus === "ready" || activeSearchResults) &&
                    `${visibleFilms.length} ${visibleFilms.length === 1 ? "film" : "films"}`}
                </span>
              </div>
              <div className={explore.filters} data-browse-section>
                <div aria-label="Filter by genre" role="group" className={styles.filters}>
                  {categories.map((category) => (
                    <Button
                      key={category}
                      variant={genre === category ? "primary" : "secondary"}
                      aria-pressed={genre === category}
                      className={styles.filter}
                      onClick={() => setGenre(category)}
                    >
                      {category === "Science Fiction" ? "Sci-fi" : category}
                    </Button>
                  ))}
                </div>
                <div className={styles.langWrap}>
                  <label htmlFor="explore-language" className="sr-only">Filter by language</label>
                  <select
                    id="explore-language"
                    className={`frame-input ${styles.langSelect} ${explore.language}`}
                    value={language}
                    onChange={(event) => setLanguage(event.target.value)}
                  >
                    {languages.map((lang) => (
                      <option key={lang.code || "all"} value={lang.code}>{lang.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              {catalogStatus === "loading" && !activeSearchResults ? <p className={styles.empty} role="status">Loading films…</p> :
                catalogStatus === "unavailable" && !activeSearchResults ? <p className={styles.empty} role="status">Films are unavailable right now.</p> :
                visibleFilms.length ? <div className={explore.grid} data-browse-grid>{visibleFilms.map((film) => renderFilm(film, undefined, "backdrop"))}</div> : (
                  <div className={styles.empty}>
                    <p>No films match your search and filters.</p>
                    <Button variant="secondary" onClick={() => {
                      setQuery("");
                      setGenre(categories[0]);
                      setLanguage("");
                      exploreInput.current?.focus();
                    }}>Clear search and filters</Button>
                  </div>
                )}
            </section>
          </div>
        ) : (
          <section aria-labelledby="library-heading" className={styles.section}>
            <div className={styles.sectionHeading}>
              <div>
                <h1 id="library-heading" className="text-heading-2">My Library</h1>
                <p className="mt-1 text-body-sm text-secondary">Films you saved to watch later.</p>
              </div>
              {library.signedIn && (
                <span className="font-mono text-caption text-secondary">
                  {visibleSaved.length} {visibleSaved.length === 1 ? "film" : "films"}
                </span>
              )}
            </div>
            {libraryStatus === "loading" ? <p className={styles.empty} role="status">Loading your library…</p> :
              libraryStatus === "unavailable" ? <p className={styles.empty} role="status">Your library is temporarily unavailable. Refresh the page to try again.</p> :
              visibleSaved.length ? <div className={styles.filmGrid}>{visibleSaved.map((film) => renderFilm(film))}</div> : (
                <div className={styles.empty}>
                  <Icon name="bookmark" />
                  <p>{library.signedIn ? (search ? "No saved films match your search." : "Save films as you browse to keep them here.") : "Log in to keep a list of the films you want to watch."}</p>
                  {!library.signedIn && <Link className="frame-button" data-variant="secondary" href={loginUrl("library")} prefetch={false}>Log in</Link>}
                </div>
              )}
          </section>
        )}
        <p className={styles.feedback} role="status">{notice}</p>
      </main>

      <dialog
        ref={modal}
        data-lenis-prevent
        aria-labelledby="film-dialog-title"
        className={`frame-dialog frame-panel ${styles.dialog}`}
        onClose={() => {
          browseScroll.current?.start();
          if (trigger.current?.isConnected) trigger.current.focus();
        }}
      >
        <Button className={styles.close} variant="ghost" aria-label="Close film details" onClick={() => modal.current?.close()}><Icon name="close" /></Button>
        {selected && (
          <>
            <p className="font-mono text-caption text-secondary">
              {"channel" in selected
                ? `${region ? regionName(region) : formatReleaseMonth(selected.releaseDate) || "Coming soon"} · ${selected.channel === "Theater" ? "Theater" : "OTT"}`
                : `${selected.year}${selected.runtime ? ` · ${selected.runtime} min` : ""}`}
            </p>
            <h2 id="film-dialog-title" className="mt-2 text-heading-3">{selected.title}</h2>
            <p className="mt-3 text-body-sm text-secondary">{selected.overview}</p>
            {library.signedIn ? (
              <form onSubmit={submitOpinion} className={styles.review}>
                <fieldset>
                  <legend className="text-body-sm font-medium">Your rating</legend>
                  <div className={styles.stars}>
                    {[1, 2, 3, 4, 5].map((value) => (
                      <label key={value} className={styles.star} data-filled={value <= rating}>
                        <input type="radio" className="sr-only" name="rating" value={value} checked={rating === value} onChange={() => setRating(value)} aria-label={`${value} out of 5`} />
                        <Icon name="star" />
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label className="text-body-sm font-medium" htmlFor="film-opinion">Your opinion <span className="font-normal text-secondary">(optional)</span></label>
                <textarea className="frame-input min-h-24 resize-y py-2" id="film-opinion" maxLength={opinionLimit} value={opinion} onChange={(event) => setOpinion(event.target.value)} placeholder="What stayed with you?" />
                <p className="text-caption text-secondary">Only you can see your rating and opinion.</p>
                <div className={styles.heroActions}>
                  <Button type="submit" disabled={!rating || pending}>Save rating</Button>
                  {wishlistButton(selected)}
                </div>
              </form>
            ) : (
              <div className={styles.review}>
                <p className="text-body-sm text-secondary">Log in to rate this film, write an opinion, or add it to your wishlist.</p>
                <Link href={loginUrl("#discover")} prefetch={false} className="frame-button w-fit" data-variant="primary">Log in</Link>
              </div>
            )}
            <p className={styles.dialogFeedback} role="status">{notice}</p>
          </>
        )}
      </dialog>
    </>
  );
}
