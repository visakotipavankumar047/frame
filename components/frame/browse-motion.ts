"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useEffect, useRef, type RefObject } from "react";

const fullMotion = "(prefers-reduced-motion: no-preference)";

export function useBrowseMotion(
  scope: RefObject<HTMLElement | null>,
  dialog: RefObject<HTMLDialogElement | null>,
  view: "discover" | "explore" | null,
  resultKey: string,
) {
  const scroll = useRef<Lenis | null>(null);

  useEffect(() => {
    const root = scope.current;
    if (!view || !root) return;

    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia(root);
    media.add(fullMotion, () => {
      const lenis = new Lenis({
        lerp: 0.095,
        autoRaf: false,
        syncTouch: false,
        stopInertiaOnNavigate: true,
      });
      scroll.current = lenis;
      if (dialog.current?.open) lenis.stop();

      const update = (time: number) => lenis.raf(time * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.lagSmoothing(0);
      gsap.ticker.add(update);

      const opening = gsap.timeline({ defaults: { ease: "power3.out" } });
      const frame = root.querySelector("[data-browse-aperture]");
      const still = root.querySelector("[data-browse-still]");
      const credit = root.querySelector("[data-film-credit]");
      let removePan: (() => void) | undefined;
      if (frame && still) {
        const scene = frame.closest("section") ?? frame;
        opening.fromTo(frame, { clipPath: "inset(14% 0 14% 0)" }, {
          clipPath: "inset(0% 0 0% 0)", duration: 1.15, clearProps: "clipPath",
        }, 0);
        opening.fromTo(still, { scale: 1.2 }, { scale: 1.1, duration: 1.3 }, 0);
        gsap.to(still, {
          yPercent: 4,
          ease: "none",
          scrollTrigger: { trigger: scene, start: "top top", end: "bottom top", scrub: 0.8 },
        });
        if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
          const pan = gsap.quickTo(still, "xPercent", { duration: 0.7, ease: "power3.out" });
          const move = (event: Event) => {
            if (!(event instanceof PointerEvent) || event.pointerType !== "mouse") return;
            const bounds = scene.getBoundingClientRect();
            pan((0.5 - (event.clientX - bounds.left) / bounds.width) * 4);
          };
          const reset = () => { pan(0); };
          scene.addEventListener("pointermove", move, { passive: true });
          scene.addEventListener("pointerleave", reset);
          removePan = () => {
            scene.removeEventListener("pointermove", move);
            scene.removeEventListener("pointerleave", reset);
          };
        }
      }
      if (credit) opening.from(credit, { opacity: 0.45, y: 10, duration: 0.65 }, 0.48);

      opening.from("[data-browse-title]", { yPercent: 100, duration: 1, stagger: 0.12 }, 0.05)
        .from("[data-browse-intro]", { opacity: 0.5, y: 14, duration: 0.72, stagger: 0.1 }, 0.35);

      const light = root.querySelector("[data-browse-light]");
      if (light) opening.fromTo(light, { xPercent: -45, opacity: 0 }, {
        xPercent: 45, opacity: 0.55, duration: 1.5, ease: "power2.out",
      }, 0).to(light, { opacity: 0, duration: 0.5 }, 1.05);

      const results = root.querySelector("[data-browse-results]");
      if (results) {
        gsap.from("[data-browse-section]", {
          y: 18,
          opacity: 0.5,
          stagger: 0.09,
          duration: 0.7,
          ease: "power3.out",
          scrollTrigger: { trigger: results, start: "top 90%", once: true },
        });
      }

      gsap.fromTo("[data-browse-progress]", { scaleX: 0 }, {
        scaleX: 1,
        ease: "none",
        scrollTrigger: { start: 0, end: () => Math.max(1, ScrollTrigger.maxScroll(window)), scrub: 0.28 },
      });

      return () => {
        removePan?.();
        gsap.ticker.remove(update);
        gsap.ticker.lagSmoothing(500, 33);
        lenis.destroy();
        scroll.current = null;
      };
    });

    return () => media.revert();
  }, [dialog, scope, view]);

  useEffect(() => {
    const root = scope.current;
    if (!view || !root) return;

    const media = gsap.matchMedia(root);
    media.add(fullMotion, () => {
      root.querySelectorAll<HTMLElement>("[data-browse-grid] .frame-movie-card").forEach((card, index) => {
        gsap.from(card, {
          opacity: 0.35,
          y: 24,
          scale: 0.98,
          duration: 0.64,
          delay: index % 4 * 0.055,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: card, start: "top 99%", once: true },
        });
      });

      // The grid's height can change when a search or page resolves.
      const refresh = requestAnimationFrame(() => ScrollTrigger.refresh());
      return () => cancelAnimationFrame(refresh);
    });

    return () => media.revert();
  }, [resultKey, scope, view]);

  return scroll;
}
