"use client";

import { useDraft } from "@/components/draft/draft-provider";
import { Check } from "@/components/ui/arrow";
import { NETWORKS } from "@/config/networks";
import { CHANNEL_ORDER } from "@/modules/draft/draft";

/** The seven networks, each switched on or off for this release. */
export function ChannelList({ className = "" }: { className?: string }) {
  const { state, dispatch } = useDraft();
  const count = state.channels.length;

  return (
    <fieldset className={className}>
      <legend className="type-overline text-muted">
        Choose your frequencies
      </legend>
      <p aria-live="polite" className="type-section-compact mt-[15px]">
        {count} {count === 1 ? "channel" : "channels"} selected
      </p>
      <ul className="border-ink desk:block mt-[27px] grid-cols-2 gap-x-6 border-t md:grid">
        {CHANNEL_ORDER.map((id) => {
          const on = state.channels.includes(id);
          return (
            <li key={id} className="border-rule desk:last:border-b-0 border-b">
              <label className="flex h-[57px] cursor-pointer items-center gap-4">
                <span className="relative flex size-6 shrink-0">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => dispatch({ type: "toggleChannel", id })}
                    className="peer border-rule bg-sheet checked:border-ink checked:bg-ink rounded-chip size-6 cursor-pointer appearance-none border"
                  />
                  <span className="text-paper pointer-events-none absolute inset-0 hidden items-center justify-center text-[16px] peer-checked:flex">
                    <Check />
                  </span>
                </span>
                <span className="type-body flex-1">{NETWORKS[id].name}</span>
                <span
                  aria-hidden
                  className={`type-overline w-[33px] ${on ? "text-ready" : "text-muted"}`}
                >
                  {on ? "On" : "Off"}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <p className="type-body-compact text-muted desk:mt-13 mt-5 max-w-[190px]">
        Each channel keeps its own caption, crop, and timing.
      </p>
    </fieldset>
  );
}
