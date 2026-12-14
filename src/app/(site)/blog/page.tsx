import type { Metadata } from "next";
import Link from "next/link";
import { financePosts, financePostSlugs } from "./posts";

export const metadata: Metadata = {
  title: "blog",
};

export default function BlogPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-10 px-6 py-20 text-white/90 sm:py-28">
      <header className="space-y-3">
        <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">blog</h1>
        <p className="max-w-prose text-lg text-white/70">
          Agentic finance, from the company ledger to the market order book.
        </p>
      </header>

      <ul className="divide-y divide-white/20 border-y border-white/20">
        {financePostSlugs.map(slug => {
          const post = financePosts[slug];

          return (
            <li key={slug}>
              <Link
                href={`/blog/${slug}`}
                className="group grid grid-cols-[1fr_auto] items-start gap-x-5 gap-y-2 rounded-sm py-6 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                <h2 className="text-xl font-semibold text-white underline decoration-transparent underline-offset-4 group-hover:decoration-white/60">
                  {post.title}
                </h2>
                <span aria-hidden className="text-lg text-emerald-200">↗</span>
                <p className="col-start-1 leading-relaxed text-white/75">{post.description}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
