import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/shell/placeholder-page";

export const metadata: Metadata = { title: "Library" };

export default function Page() {
  return (
    <PlaceholderPage
      title="Library"
      purpose="Every image and film made or uploaded, ready to reuse."
      outsideDemo
    />
  );
}
