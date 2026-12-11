import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allSlugs, formatDate, posts } from "@/content/posts";
import p from "../../pages.module.css";

export function generateStaticParams() {
  return allSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/research/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = posts.find((x) => x.slug === slug);
  return post ? { title: post.title, description: post.summary } : {};
}

export default async function Post({ params }: PageProps<"/research/[slug]">) {
  const { slug } = await params;
  const post = posts.find((x) => x.slug === slug);
  if (!post) notFound();
  return (
    <article className="wrap" style={{ paddingTop: "clamp(140px, 18vw, 200px)", paddingBottom: 120 }}>
      <div className={p.postMeta}>
        <time dateTime={post.date}>{formatDate(post.date)}</time>
        {post.draft && <span className="tag">Draft</span>}
      </div>
      <h1 className="display" style={{ margin: "20px 0 56px", maxWidth: 900 }}>
        {post.title}
      </h1>
      <div className={p.prose}>{post.body}</div>
      <Link href="/research" className={`link-arrow ${p.back}`}>
        ← Research &amp; Insights
      </Link>
    </article>
  );
}
