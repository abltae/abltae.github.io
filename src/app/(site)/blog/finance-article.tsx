import Link from "next/link";
import type { ComponentType } from "react";
import { ArticleAnalytics } from "./article-analytics";
import { financePosts, financePostSlugs, type FinancePostSlug } from "./posts";
import type { FigureNumber } from "./simulation-ui";

export function FinanceArticle({ slug, Figure }: {
  slug: FinancePostSlug;
  Figure: ComponentType<{ number: FigureNumber }>;
}) {
  const post = financePosts[slug];

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-20 text-white/90 sm:py-28">
      <ArticleAnalytics slug={slug} />
      <article className="space-y-9 text-base leading-relaxed sm:text-lg">
        <header className="space-y-4">
          <Link
            href="/blog"
            className="inline-block rounded-sm text-sm text-white underline decoration-white/40 underline-offset-4 hover:decoration-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            ← All posts
          </Link>
          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">{post.title}</h1>
          <p className="text-xl leading-snug text-white/75">{post.description}</p>
        </header>

        {post.introduction.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        {post.sections.map(({ heading, body }) => (
          <section key={heading} className="space-y-3">
            <h2 className="text-2xl font-semibold tracking-tight text-white">{heading}</h2>
            {body.map(block => typeof block === "string"
              ? <p key={block}>{block}</p>
              : <Figure key={block} number={block} />
            )}
          </section>
        ))}
      </article>

      <nav aria-label="Related articles" className="mt-12 space-y-3 border-t border-white/20 pt-6">
        <h2 className="font-semibold text-white">More on agentic finance</h2>
        <ul className="space-y-2">
          {financePostSlugs.filter(related => related !== slug).map(related => (
            <li key={related}>
              <Link
                href={`/blog/${related}`}
                className="rounded-sm text-white/80 underline decoration-white/40 underline-offset-4 hover:decoration-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                {financePosts[related].title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <p className="mt-6 text-sm text-white/65">
        Article views log a coarse browser profile to your browser console.
      </p>
    </main>
  );
}
