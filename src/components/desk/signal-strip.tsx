import { Arrow } from "@/components/ui/arrow";
import { SAMPLE } from "@/modules/sample/data";

const toneClass = { ready: "text-ready", review: "text-review" } as const;

/** Four figures in a row under the desk (desktop). */
export function SignalStrip() {
  return (
    <section
      aria-label="The signal, last 30 days"
      className="border-ink desk:block mt-[35px] hidden border-t pt-[17px] pb-6"
    >
      <p className="type-overline text-muted">The signal / last 30 days</p>
      <dl className="mt-[21px] grid grid-cols-[324px_352px_352px_1fr]">
        {SAMPLE.signal.map((item, index) => (
          <div
            key={item.label}
            className={index > 0 ? "border-rule border-l pl-7" : "pr-7"}
          >
            <dt className="type-overline text-muted">{item.label}</dt>
            <dd className="type-display mt-3 text-[47px]">{item.value}</dd>
            <dd className={`type-caption mt-[15px] ${toneClass[item.tone]}`}>
              {item.tone === "ready" && <Arrow className="mr-1.5" />}
              {item.delta}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** The same four figures as a 2 × 2 grid (tablet and mobile). */
export function SignalGrid() {
  return (
    <dl
      aria-label="The signal, last 30 days"
      className="desk:hidden grid grid-cols-2 gap-x-4 gap-y-3 md:gap-y-6"
    >
      {SAMPLE.signal.map((item) => (
        <div
          key={item.label}
          className="border-rule relative h-[62px] border-b md:h-[120px]"
        >
          <dt className="type-overline text-muted">{item.shortLabel}</dt>
          <dd className="type-display md:type-title mt-[5px] text-[27px] md:mt-3">
            {item.value}
          </dd>
          <dd
            className={`type-caption mt-[15px] hidden md:block ${toneClass[item.tone]}`}
          >
            {item.tone === "ready" && <Arrow className="mr-1.5" />}
            {item.delta}
          </dd>
          <dd
            className={`type-overline absolute top-8 left-[110px] normal-case max-[359px]:right-0 max-[359px]:left-auto md:hidden ${toneClass[item.tone]}`}
          >
            {item.compactDelta}
          </dd>
        </div>
      ))}
    </dl>
  );
}
