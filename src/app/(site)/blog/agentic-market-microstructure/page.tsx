import type { Metadata } from "next";
import { FinanceArticle } from "../finance-article";
import { financePosts } from "../posts";
import { MarketSimulation } from "./market-simulation";

const slug = "agentic-market-microstructure";
const post = financePosts[slug];

export const metadata: Metadata = {
  title: post.title,
  description: post.description,
};

export default function Page() {
  return (
    <FinanceArticle slug={slug}>
      <MarketSimulation />
    </FinanceArticle>
  );
}
