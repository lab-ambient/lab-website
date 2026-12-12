import Link from "next/link";
import { Fragment } from "react";
import { projects, type Project } from "@/content/projects";
import { posts, formatDate } from "@/content/posts";
import { likes, site } from "@/content/site";
import { AmbientField } from "./field/AmbientField";
import { DotArt } from "./DotArt";
import s from "./sections.module.css";

export function ProjectCard({ p, full = false }: { p: Project; full?: boolean }) {
  return (
    <article className={`${s.card} ${full ? s.full : ""}`} id={full ? p.slug : undefined}>
      <div className={s.art}>
        <DotArt name={p.slug} g={0.55} />
      </div>
      <div className={s.cardTop}>
        <h3 className={full ? "h2" : "h3"}>{p.name}</h3>
        <span className={s.status}>{p.status}</span>
      </div>
      <p className={s.line}>{p.line}</p>
      {full && (
        <>
          <p className={s.summary}>{p.summary}</p>
          <div className={s.tags}>
            {p.tags.map((t) => (
              <span key={t} className="tag">
                {t}
              </span>
            ))}
          </div>
        </>
      )}
      <div className={s.cardFoot}>
        <span className={s.meta}>
          {p.language} · {p.licence}
        </span>
        <span className={s.links}>
          {full && p.evidence && (
            <a href={p.evidence} target="_blank" rel="noreferrer">
              Results ↗
            </a>
          )}
          {p.paper && (
            <a href={p.paper} target="_blank" rel="noreferrer">Paper ↗</a>
          )}
          {p.docs?.startsWith("/") ? (
            <Link href={p.docs}>Website →</Link>
          ) : p.docs && (
            <a href={p.docs} target="_blank" rel="noreferrer">
              Website ↗
            </a>
          )}
          <a href={p.repo} target="_blank" rel="noreferrer">
            Code ↗
          </a>
        </span>
      </div>
    </article>
  );
}

export function ProjectGrid({ full = false }: { full?: boolean }) {
  return (
    <div className={full ? s.rows : s.grid}>
      {projects.filter((p) => full || p.featured).map((p) => (
        <ProjectCard key={p.slug} p={p} full={full} />
      ))}
    </div>
  );
}

export function PostList() {
  if (!posts.length) {
    return <p className={s.empty}>The first notes from the lab are on their way.</p>;
  }
  return (
    <ul className={s.posts}>
      {posts.map((p) => (
        <li key={p.slug}>
          <Link href={`/research/${p.slug}`} className={s.post}>
            <time dateTime={p.date}>{formatDate(p.date)}</time>
            <span className={s.postTitle}>
              {p.title}
              {p.draft && <span className="tag">Draft</span>}
            </span>
            <span className={s.postSum}>{p.summary}</span>
            <span aria-hidden="true" className={s.postArrow}>
              →
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/* rows that leave the site, laid out like the notes list */
export function OutLinks({ items }: { items: readonly { label: string; title: string; text: string; href: string }[] }) {
  return (
    <ul className={s.posts}>
      {items.map((x) => (
        <li key={x.href}>
          <a href={x.href} target="_blank" rel="noreferrer" className={s.post}>
            <span className={s.postLabel}>{x.label}</span>
            <span className={s.postTitle}>{x.title}</span>
            <span className={s.postSum}>{x.text}</span>
            <span aria-hidden="true" className={s.postArrow}>
              ↗
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/* the manifesto and the call to action, over a field of ripples */
export function ClosingCall() {
  return (
    <section className={s.closing}>
      <div className={s.call}>
        <AmbientField shape="ripple" grain={11} reach={38} label="Rings of fused dots spreading slowly outward" />
        <div className={s.callCopy}>
          <h2 className="h2">
            {/* the hero's words, in the hero's order */}
            Make intelligence <span className="dim">as ordinary as</span>{" "}
            {likes.map((l, i) => (
              <Fragment key={l.word}>
                {i === 0 ? null : i === likes.length - 1 ? (
                  <>
                    {" "}
                    <span className="dim">and</span>{" "}
                  </>
                ) : (
                  ", "
                )}
                {l.word}
              </Fragment>
            ))}
            .
          </h2>
          <div className={s.ctas}>
            <Link href="/join" className="btn solid">
              Join us
            </Link>
            <a href={site.github} target="_blank" rel="noreferrer" className="btn">
              Follow on GitHub <span className="arrow">↗</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export function PageHead({ eyebrow, title, lede }: { eyebrow: string; title: React.ReactNode; lede?: React.ReactNode }) {
  return (
    <header className={`wrap ${s.pageHead}`}>
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="display">{title}</h1>
      {lede && <p className="lede">{lede}</p>}
    </header>
  );
}
