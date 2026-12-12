import Link from "next/link";
import { site } from "@/content/site";
import { Lockup } from "./Lockup";
import styles from "./chrome.module.css";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`wrap ${styles.foot}`}>
        <div className={styles.footBrand}>
          <Lockup h={48} id="ftr" />
        </div>
        <nav className={styles.footNav} aria-label="Footer">
          <div>
            <p className="eyebrow">Lab</p>
            <Link href="/about">About</Link>
            <Link href="/join">Join us</Link>
          </div>
          <div>
            <p className="eyebrow">Work</p>
            <Link href="/research">Research &amp; Insights</Link>
            <Link href="/products#orbit">ORBIT</Link>
            <Link href="/products#ai-nas">AI NAS</Link>
          </div>
          <div>
            <p className="eyebrow">Elsewhere</p>
            <a href={site.github} target="_blank" rel="noreferrer">
              GitHub ↗
            </a>
            {site.email && <a href={`mailto:${site.email}`}>{site.email}</a>}
          </div>
        </nav>
      </div>
      <div className={`wrap ${styles.legal}`}>
        <span>© 2026 Lab Ambient</span>
        <span>Open source under each project&rsquo;s licence</span>
      </div>
    </footer>
  );
}
