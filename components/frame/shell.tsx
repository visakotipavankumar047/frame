"use client";

import gsap from "gsap";
import { MotionConfig, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, type ReactNode, type RefObject } from "react";
import { Logo } from "./brand";
import { Footer } from "./footer";
import styles from "./film-home.module.css";

const navGroups = [
  {
    label: "Browse",
    items: [
      { href: "/", label: "Home", icon: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" },
      { href: "/discover", label: "Discover", icon: "M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm3.5 6.5-2.1 5.6-5.6 2.1 2.1-5.6 5.6-2.1Z" },
      { href: "/explore", label: "Explore", icon: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm10 2-4.35-4.35" },
    ],
  },
  {
    label: "Your cinema",
    items: [{ href: "/library", label: "My Library", icon: "M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4-6 4Z" }],
  },
];

function NavActiveIndicator({ href }: { href: string }) {
  const pathname = usePathname();
  if (pathname !== href) return null;
  return (
    <motion.span
      layoutId="sidebar-active-bg"
      className={styles.navActiveBg}
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
      aria-hidden="true"
    />
  );
}

function RouteTransition({ target }: { target: RefObject<HTMLDivElement | null> }) {
  const pathname = usePathname();
  const prevPath = useRef(pathname);

  useEffect(() => {
    if (prevPath.current === pathname) return;
    prevPath.current = pathname;

    const el = target.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tween = gsap.fromTo(
      el,
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.35, ease: "power2.out", clearProps: "transform,opacity" },
    );
    return () => { tween.kill(); };
  }, [pathname, target]);

  return null;
}

export function FrameShell({ children }: { children: ReactNode }) {
  const workspace = useRef<HTMLDivElement>(null);

  return (
    <MotionConfig reducedMotion="user">
      <div className={styles.shell}>
        <a className={styles.skip} href="#main-content">Skip to content</a>
        <aside className={styles.sidebar} aria-label="Primary">
          <Link href="/" aria-label="FRAME home" className={styles.brand}><Logo compact /></Link>
          <nav aria-label="Main navigation" className={styles.sidebarNav}>
            {navGroups.map((group) => (
              <div key={group.label} className={styles.navGroup}>
                <p className={styles.navLabel}>{group.label}</p>
                {group.items.map((item) => (
                  <Link key={item.href} href={item.href} className={styles.navItem}>
                    <Suspense fallback={null}>
                      <NavActiveIndicator href={item.href} />
                    </Suspense>
                    <span className={styles.navContent}>
                      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                        <path d={item.icon} />
                      </svg>
                      <span>{item.label}</span>
                    </span>
                  </Link>
                ))}
              </div>
            ))}
          </nav>
        </aside>
        <div ref={workspace} className={styles.workspace}>
          <Suspense fallback={null}>
            <RouteTransition target={workspace} />
          </Suspense>
          <div className={styles.workspaceBody}>{children}</div>
          <Footer />
        </div>
      </div>
    </MotionConfig>
  );
}
