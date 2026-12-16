import type { Metadata } from "next";
import { Suspense } from "react";
import { MakeScreen } from "@/components/make/make-screen";
import { parseMode } from "@/modules/draft/draft";

export const metadata: Metadata = { title: "Make" };

async function Make({
  searchParams,
}: Pick<PageProps<"/demo/make">, "searchParams">) {
  const { mode } = await searchParams;
  return <MakeScreen mode={parseMode(mode)} />;
}

export default function Page({ searchParams }: PageProps<"/demo/make">) {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <Make searchParams={searchParams} />
    </Suspense>
  );
}
