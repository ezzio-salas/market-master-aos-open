import type { ReactNode } from "react";
import { AppLink } from "@/components/shell/app-link";
import { MAKE_MODES, type MakeMode } from "@/modules/draft/draft";

export type Step = "brief" | "generate" | "adapt" | "broadcast";

const STEPS: { id: Step; index: string; label: string }[] = [
  { id: "brief", index: "01", label: "Brief" },
  { id: "generate", index: "02", label: "Generate" },
  { id: "adapt", index: "03", label: "Adapt" },
  { id: "broadcast", index: "04", label: "Broadcast" },
];

/** The four-step path across the top of Make and Distribute. Display only. */
export function StepRail({ active }: { active: Step[] }) {
  return (
    <ol
      aria-label="Production path"
      className="type-label mt-[31px] hidden grid-cols-4 gap-6 md:grid"
    >
      {STEPS.map((step) => {
        const on = active.includes(step.id);
        return (
          <li
            key={step.id}
            aria-current={on ? "step" : undefined}
            className={`border-b pb-3 whitespace-pre ${
              on ? "border-signal text-ink" : "border-rule text-muted"
            }`}
          >
            {step.index}
            {"  "}
            {step.label}
          </li>
        );
      })}
    </ol>
  );
}

const MODE_LABELS: Record<MakeMode, string> = {
  image: "Image",
  video: "Video",
  slides: "Slides",
  text: "Text",
};

/** Image / Video / Slides / Text. Each is a link, so a mode can be shared. */
export function ModeTabs({
  mode,
  className = "",
}: {
  mode: MakeMode;
  className?: string;
}) {
  return (
    <nav aria-label="What to make" className={className}>
      <ul className="flex gap-2 md:gap-2">
        {MAKE_MODES.map((item) => {
          const current = item === mode;
          return (
            <li key={item} className="flex-1 md:flex-none">
              <AppLink
                href={item === "image" ? "/make" : `/make?mode=${item}`}
                aria-current={current ? "page" : undefined}
                className={`touch-target rounded-chip type-control flex h-11 items-center px-[15px] md:h-[38px] md:w-[65px] md:px-2.5 ${
                  current
                    ? "bg-ink text-paper focus-ring"
                    : "bg-well text-muted hover:text-ink"
                }`}
              >
                {MODE_LABELS[item]}
              </AppLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** The heading block above the step rail. */
export function ScreenHero({
  title,
  mobileTitle,
  kicker,
  status,
  mobileKicker,
  mobileStatus,
}: {
  title: string;
  mobileTitle: string;
  kicker: string;
  status: string;
  mobileKicker: ReactNode;
  mobileStatus: ReactNode;
}) {
  return (
    <header className="pt-[17px] md:pt-[26px]">
      <div className="flex items-start justify-between gap-6">
        <h1 className="type-title md:type-display desk:text-[49px] md:text-[40px]">
          <span className="md:hidden">{mobileTitle}</span>
          <span className="hidden md:inline">{title}</span>
        </h1>
        <p className="type-overline text-muted desk:w-[248px] mt-[15px] hidden shrink-0 md:block">
          {status}
        </p>
      </div>
      <p className="type-caption text-muted mt-3 ml-0.5 hidden uppercase md:block">
        {kicker}
      </p>
      <div className="type-overline text-muted mt-[9px] flex justify-between md:hidden">
        <p>{mobileKicker}</p>
        <p>{mobileStatus}</p>
      </div>
    </header>
  );
}

/**
 * The bar under a workbench: where the screen stands, a reassurance, and the
 * one deliberate action. On mobile only the action shows, pinned above the
 * dock so it stays within thumb reach.
 */
export function ActionBar({
  status,
  note,
  notice,
  children,
}: {
  status: string;
  note: ReactNode;
  /** Shown above the action after it is pressed. */
  notice?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="bg-paper sticky bottom-(--dock-height) z-5 mt-2 pt-2 md:static md:mt-7 md:pt-0">
      <div role="status">
        {notice && (
          <p className="bg-tint type-body-compact border-ink mb-2 border-l-2 px-4 py-3 md:mb-4">
            {notice}
          </p>
        )}
      </div>
      <div className="md:border-ink pb-2 md:flex md:items-center md:border-t md:py-3.5">
        <p className="type-label desk:w-[300px] hidden shrink-0 pr-6 uppercase md:block">
          {status}
        </p>
        <div className="type-body-compact text-muted desk:block hidden flex-1">
          {note}
        </div>
        <div className="flex gap-4 md:ml-auto">{children}</div>
      </div>
    </div>
  );
}

/** A small uppercase heading for a pane. */
export function PaneLabel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <p className={`type-overline text-muted ${className}`}>{children}</p>;
}

export const textAreaClass =
  "border-rule bg-sheet type-body rounded-control block w-full resize-none border px-[15px] py-[13px]";
