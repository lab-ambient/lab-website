"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { site } from "@/content/site";
import { Lockup } from "./Lockup";
import styles from "./chrome.module.css";

export function Header() {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(path);

  /* close the menu on navigation */
  if (path !== lastPath) {
    setLastPath(path);
    setOpen(false);
  }

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header className={`${styles.header} ${scrolled || open ? styles.solid : ""}`}>
      <div className={`wrap ${styles.bar}`}>
        <Link href="/" className={styles.brand} aria-label={`${site.name} home`}>
          <Lockup h={40} id="hdr" />
        </Link>
        <nav className={`${styles.nav} ${open ? styles.open : ""}`} aria-label="Main">
          {site.nav.map((n) => (
            <Link key={n.href} href={n.href} className={path.startsWith(n.href) ? styles.active : ""}>
              {n.label}
            </Link>
          ))}
          <a href={site.github} target="_blank" rel="noreferrer" className={styles.gh}>
            GitHub <span aria-hidden="true">↗</span>
          </a>
        </nav>
        <button
          className={styles.menu}
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}
