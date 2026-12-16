import type { Metadata } from "next";
import { DeskScreen } from "@/components/desk/desk-screen";

// A layout's title template skips the page of its own segment.
export const metadata: Metadata = {
  title: { absolute: "Broadcast desk · AOS demo" },
};

export default function Page() {
  return <DeskScreen />;
}
