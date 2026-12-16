import type { Metadata } from "next";
import { ReleaseScreen } from "@/components/distribute/release-screen";

export const metadata: Metadata = { title: "Release desk" };

export default function Page() {
  return <ReleaseScreen />;
}
