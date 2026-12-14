import type { Metadata } from "next";
import { FinanceArticle } from "../finance-article";
import { financePosts } from "../posts";
import { TreasurySimulation } from "./treasury-simulation";

const slug = "machine-to-machine-treasury";
const post = financePosts[slug];

export const metadata: Metadata = {
  title: post.title,
  description: post.description,
};

export default function Page() {
  return (
    <FinanceArticle slug={slug}>
      <TreasurySimulation />
    </FinanceArticle>
  );
}
