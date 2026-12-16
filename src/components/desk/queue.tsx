"use client";

import { useDraft } from "@/components/draft/draft-provider";
import { AppLink } from "@/components/shell/app-link";
import { Arrow } from "@/components/ui/arrow";
import { queueView, type QueueRow } from "@/modules/draft/draft";
import { SAMPLE } from "@/modules/sample/data";
import { QueueArt } from "./queue-art";

/** Marks the row the visitor scheduled: it is a record here, not a real post. */
const simulated = (item: QueueRow) => (item.byVisitor ? " · simulated" : "");

function Row({ item }: { item: QueueRow }) {
  const tone = item.status === "review" ? "text-review" : "text-ready";
  return (
    <li>
      <AppLink
        href={item.href}
        className="desk:gap-5 desk:border-rule desk:border-b desk:py-5 desk:last:border-b-0 group flex gap-3.5 pt-[11px] md:gap-[23px] md:pt-5"
      >
        <QueueArt
          art={item.art}
          className="desk:w-[98px] w-13 shrink-0 self-start md:w-[76px]"
        />
        <div className="md:border-rule desk:border-b-0 desk:pb-0 flex min-w-0 flex-1 gap-4 md:border-b md:pb-3">
          <div className="min-w-0 flex-1">
            <p className={`type-caption desk:block hidden uppercase ${tone}`}>
              {item.statusLabel}
              {simulated(item)}
            </p>
            <h3 className="type-body-compact md:type-section desk:mt-2 md:mt-[9px]">
              <span className="desk:hidden">{item.title}</span>
              <span className="desk:inline hidden">
                {item.titleLines[0]}
                <br />
                {item.titleLines[1]}
              </span>
            </h3>
            <p className="type-caption md:type-body-compact text-muted desk:mt-[7px] mt-[5px] md:mt-3">
              {item.destinations}
            </p>
            <p className={`type-overline mt-[7px] md:hidden ${tone}`}>
              {item.compactStatus}
              {simulated(item)}
            </p>
          </div>
          <div className="desk:hidden hidden w-[221px] shrink-0 flex-col justify-between pt-[15px] pb-[9px] md:flex">
            <p className={`type-overline ${tone}`}>
              {item.statusLabel}
              {simulated(item)}
            </p>
            <p className="type-caption pl-28 whitespace-pre">
              Review{"  "}
              <Arrow />
            </p>
          </div>
          <span
            aria-hidden
            className="type-section desk:block mr-2 hidden self-center pt-9"
          >
            <Arrow bold />
          </span>
        </div>
      </AppLink>
    </li>
  );
}

export function Queue() {
  const { queue } = SAMPLE;
  const { state } = useDraft();
  return (
    <section aria-labelledby="queue-heading" className="flex flex-col">
      <div className="border-ink desk:pb-[17px] flex items-baseline justify-between border-b pb-[9px] md:pb-[9px]">
        <h2 id="queue-heading" className="type-section">
          <span className="md:hidden">Up next</span>
          <span className="hidden md:inline">The next broadcast</span>
        </h2>
        <p className="type-overline text-muted desk:mr-11">
          {queue.total} in queue
        </p>
      </div>
      <ul className="desk:pt-0 flex flex-1 flex-col pt-1 md:pt-0">
        {queueView(state).map((item) => (
          <Row key={item.id} item={item} />
        ))}
      </ul>
      <AppLink
        href="/distribute"
        className="bg-ink text-paper focus-ring-paper desk:flex hidden h-[61px] items-center px-4"
      >
        <span className="type-section text-signal w-[54px]">
          {String(queue.needsReview).padStart(2, "0")}
        </span>
        <span className="type-body flex-1">posts need your eye</span>
        <span className="type-caption mr-12 whitespace-pre">
          Review now{"  "}
          <Arrow />
        </span>
      </AppLink>
    </section>
  );
}
