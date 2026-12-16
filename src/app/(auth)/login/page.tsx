import type { Metadata } from "next";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="flex w-full max-w-xs flex-col gap-3">
        <div className="flex items-center gap-4 pb-4">
          <span className="bg-signal type-display px-2 text-[44px]">AOS</span>
          <h1 className="type-overline">
            Market Master
            <br />
            Social operating system
          </h1>
        </div>
        <a
          href="/auth/login?returnTo=/"
          className={buttonClass("primary", "mt-2")}
        >
          Sign in
        </a>
      </div>
    </main>
  );
}
