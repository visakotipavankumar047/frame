import Link from "next/link";
import { brand, Logo } from "./brand";
import styles from "./film-home.module.css";

export function Footer() {
  return (
    <footer className={styles.footerWrap}>
      <div className={styles.footer}>
        <Link href="/" aria-label="FRAME home"><Logo compact /></Link>
        <p className="text-body-sm text-secondary">{brand.tagline}</p>
      </div>
    </footer>
  );
}
