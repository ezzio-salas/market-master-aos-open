import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/shell/placeholder-page";

export const metadata: Metadata = { title: "Signals" };

export default function Page() {
  return (
    <PlaceholderPage
      title="Signals"
      purpose="How each post and each network is performing, and what that says about what to make next."
      outsideDemo
    />
  );
}
