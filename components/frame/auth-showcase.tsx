import Image from "next/image";
import type { ReactNode } from "react";
import { Logo } from "./brand";
import styles from "./auth-showcase.module.css";

const columns = [
  ["/films/693134.jpg", "/films/872585.jpg", "/films/666277.jpg", "/films/157336.jpg"],
  ["/films/438631.jpg", "/films/545611.jpg", "/films/496243.jpg", "/films/329865.jpg"],
  ["/films/634649.jpg", "/films/1050035.jpg", "/films/792307.jpg", "/films/11324.jpg"],
];

export function AuthShowcase({
  side,
  quote,
  author,
  children,
}: {
  side: "left" | "right";
  quote: string;
  author: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.split} data-side={side}>
      <section className={styles.visual} aria-label="Featured cinema posters">
        <div className={styles.marqueeGrid} aria-hidden="true">
          {columns.map((posters, colIndex) => (
            <div
              key={colIndex}
              className={styles.column}
              data-direction={colIndex === 1 ? "down" : "up"}
            >
              {[...posters, ...posters].map((src, idx) => (
                <div key={`${src}-${idx}`} className={styles.poster}>
                  <Image src={src} alt="" fill unoptimized sizes="220px" />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className={styles.scrim} aria-hidden="true" />
        <div className={styles.caption}>
          <Logo compact />
          <blockquote className={styles.quote}>“{quote}”</blockquote>
          <p className={styles.author}>— {author}</p>
        </div>
      </section>
      <div className={styles.formPane}>{children}</div>
    </div>
  );
}
