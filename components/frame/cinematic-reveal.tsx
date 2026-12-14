"use client";

import gsap from "gsap";
import { useEffect, useRef, type ReactNode } from "react";

export function CinematicReveal({ children }: { children: ReactNode }) {
  const region = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = gsap.matchMedia(region);
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from("[data-reveal]", {
        opacity: 0.65,
        y: 14,
        duration: 0.9,
        stagger: 0.08,
        ease: "power3.out",
      });
    });
    return () => media.revert();
  }, []);

  return <div ref={region} className="contents">{children}</div>;
}
