import type { Metadata } from "next";
import Link from "next/link";
import { description as motornet } from "./motornet/description";

export const metadata: Metadata = {
  title: "blog",
};

// Newest first. Add an entry here to publish a post; `href` is for posts with a page of their own.
const posts: { date: string; title: string; body: string; href?: string }[] = [
  { date: "2026-12-24", title: "motornet", body: motornet, href: "/blog/motornet" },
];

export default function BlogPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-12 px-6 py-20 text-white/90 sm:py-28">
      <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">blog</h1>

      {posts.length === 0 ? (
        <p className="text-white/60">Coming soon.</p>
      ) : (
        <ol className="flex flex-col gap-10">
          {posts.map(post => (
            <li key={post.date + post.title}>
              <article className="flex flex-col gap-2">
                <time dateTime={post.date} className="font-mono text-xs tracking-[0.2em] text-white/60">
                  {post.date}
                </time>
                <h2 className="text-xl font-semibold text-white">
                  {post.href ? (
                    <Link
                      href={post.href}
                      className="hit-area underline decoration-white/30 underline-offset-4 transition-[text-decoration-color] duration-150 ease-out hover:decoration-white focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white active:text-white/70"
                    >
                      {post.title}
                    </Link>
                  ) : (
                    post.title
                  )}
                </h2>
                <p>{post.body}</p>
              </article>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}
