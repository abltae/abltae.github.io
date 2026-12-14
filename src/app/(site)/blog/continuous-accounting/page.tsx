import type { Metadata } from "next";
import { FinanceArticle } from "../finance-article";
import { financePosts } from "../posts";
import { CloseSimulation } from "./close-simulation";

const slug = "continuous-accounting";
const post = financePosts[slug];

export const metadata: Metadata = {
  title: post.title,
  description: post.description,
};

export default function Page() {
  return (
    <FinanceArticle slug={slug}>
      <CloseSimulation />
    </FinanceArticle>
  );
}
