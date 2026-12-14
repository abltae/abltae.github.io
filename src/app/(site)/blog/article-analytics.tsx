"use client";

import { useEffect, useRef } from "react";
import type { FinancePostSlug } from "./posts";

function sizeClass(width: number) {
  if (width < 640) return "compact";
  if (width < 1024) return "medium";
  return "wide";
}

function profileFingerprint(profile: string) {
  // A short hash labels a coarse profile shared by browsers with similar settings.
  let hash = 2166136261;

  for (const character of profile) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  }

  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function ArticleAnalytics({ slug }: { slug: FinancePostSlug }) {
  const loggedSlug = useRef<FinancePostSlug | null>(null);

  useEffect(() => {
    if (loggedSlug.current === slug) return;
    loggedSlug.current = slug;

    const profile = {
      language: navigator.language.split("-")[0] || "unknown",
      screenClass: sizeClass(Math.min(window.screen.width, window.screen.height)),
      pointer: window.matchMedia("(pointer: coarse)").matches ? "coarse" : "other",
      darkMode: window.matchMedia("(prefers-color-scheme: dark)").matches,
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    };

    console.log("[blog] article_view", {
      article: slug,
      path: `/blog/${slug}`,
      viewedAt: new Date().toISOString(),
      fingerprint: profileFingerprint(JSON.stringify(profile)),
      viewportClass: sizeClass(window.innerWidth),
      ...profile,
    });
  }, [slug]);

  return null;
}
