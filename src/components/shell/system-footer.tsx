"use client";

import { Suspense } from "react";
import { ScreenName } from "./nav-links";
import { useShellInfo } from "./shell-info";

/** The status strip under the desk and the placeholder pages. Not on mobile. */
export function SystemFooter() {
  const { workspace, credits, engines, autosaves } = useShellInfo();

  return (
    <footer className="border-ink type-overline text-muted mt-auto hidden items-center justify-between border-t py-3 md:flex">
      {/* With no balance to show, the workspace line is the tablet strip too. */}
      <p
        className={
          credits ? "desk:block hidden whitespace-pre" : "whitespace-pre"
        }
      >
        AOS /{" "}
        <Suspense fallback={null}>
          <ScreenName />
        </Suspense>
        {"  —  "}
        {workspace}
      </p>
      {credits && <p className="desk:hidden">{credits}</p>}
      {engines && <p className="desk:hidden">{engines.join(" / ")}</p>}
      <div className="desk:flex hidden">
        {credits && <p className="w-[336px]">{credits}</p>}
        {autosaves && <p>All changes saved</p>}
      </div>
    </footer>
  );
}
