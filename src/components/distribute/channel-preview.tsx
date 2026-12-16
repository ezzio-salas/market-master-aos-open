"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { useDraft } from "@/components/draft/draft-provider";
import { Poster, POSTER_ALT } from "@/components/poster/poster";
import { useInert } from "@/components/shell/preview-note";
import { Arrow, Check } from "@/components/ui/arrow";
import { NETWORKS, type NetworkId } from "@/config/networks";
import { captionFor, channelProblems } from "@/modules/draft/draft";
import { CHANNEL_FORMATS, SAMPLE } from "@/modules/sample/data";

const number = new Intl.NumberFormat("en-US");
const { release, workspace } = SAMPLE;

/** One tab per selected channel. Arrow keys move between them. */
function ChannelTabs({
  baseId,
  variant,
}: {
  baseId: string;
  variant: "rule" | "chips";
}) {
  const { state, dispatch } = useDraft();
  const refs = useRef(new Map<NetworkId, HTMLButtonElement>());

  const onKeyDown = (event: KeyboardEvent, id: NetworkId) => {
    const list = state.channels;
    const index = list.indexOf(id);
    const target =
      event.key === "ArrowRight"
        ? list[(index + 1) % list.length]
        : event.key === "ArrowLeft"
          ? list[(index - 1 + list.length) % list.length]
          : event.key === "Home"
            ? list[0]
            : event.key === "End"
              ? list[list.length - 1]
              : null;
    if (!target) return;
    event.preventDefault();
    dispatch({ type: "showChannel", id: target });
    refs.current.get(target)?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="Channel"
      className={
        variant === "rule"
          ? "border-rule type-label hidden flex-wrap gap-x-8 gap-y-3.5 border-b pb-[11px] md:flex"
          : "type-overline grid grid-cols-3 gap-[7px] normal-case md:hidden"
      }
    >
      {state.channels.map((id) => {
        const selected = id === state.activeChannel;
        const failing = channelProblems(state, id).length > 0;
        return (
          <button
            key={id}
            ref={(element) => {
              if (element) refs.current.set(id, element);
              else refs.current.delete(id);
            }}
            type="button"
            role="tab"
            id={`${baseId}-${variant}-tab-${id}`}
            aria-selected={selected}
            aria-controls={`${baseId}-panel`}
            tabIndex={selected ? 0 : -1}
            onClick={() => dispatch({ type: "showChannel", id })}
            onKeyDown={(event) => onKeyDown(event, id)}
            className={
              variant === "rule"
                ? `touch-target flex h-[30px] min-w-[118px] items-start gap-2 border-b text-left ${
                    selected
                      ? "border-signal text-ink"
                      : "text-muted hover:text-ink border-transparent"
                  }`
                : `rounded-chip flex h-11 items-center gap-1.5 px-[9px] ${
                    selected ? "bg-ink text-paper focus-ring" : "bg-well"
                  }`
            }
          >
            {variant === "chips" && !failing && <Check />}
            {NETWORKS[id].name}
            {failing && (
              <span
                className={selected && variant === "chips" ? "" : "text-review"}
              >
                <span aria-hidden>●</span>
                <span className="sr-only"> needs attention</span>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** The preview and caption for whichever channel's tab is open. */
export function ChannelPreview() {
  const { state, dispatch } = useDraft();
  const [editing, setEditing] = useState(false);
  const captionField = useRef<HTMLTextAreaElement>(null);
  const baseId = useId();
  const inert = useInert();
  const id = state.activeChannel;

  if (!id) {
    return (
      <div className="bg-well desk:min-h-[589px] flex min-h-[220px] items-center justify-center p-5">
        <p className="type-body text-muted">Choose a channel to preview it.</p>
      </div>
    );
  }

  const network = NETWORKS[id];
  const caption = captionFor(state, id);
  const length = [...caption].length;
  const over = length > network.captionLimit;
  const problems = channelProblems(state, id);
  const captionId = `${baseId}-caption`;
  const countId = `${baseId}-count`;

  // "Edit caption" (mobile) reveals the text area; put the cursor in it so
  // the keyboard opens without a second tap.
  const toggleEditing = () => {
    setEditing(!editing);
    if (!editing) requestAnimationFrame(() => captionField.current?.focus());
  };

  return (
    <div className="flex flex-col gap-[18px] md:block">
      <ChannelTabs baseId={baseId} variant="chips" />
      <div className="bg-well desk:min-h-[589px] px-3 pt-[13px] pb-3 md:px-5 md:pt-[17px] md:pb-5">
        <ChannelTabs baseId={baseId} variant="rule" />
        <div
          role="tabpanel"
          id={`${baseId}-panel`}
          aria-label={`${network.name} post`}
        >
          <p className="type-caption text-muted mt-[19px] hidden md:block">
            {workspace.handle} /{" "}
            <span className="uppercase">{CHANNEL_FORMATS[id]}</span>
          </p>

          <div className="flex gap-3.5 md:mt-[22px] md:gap-6">
            <div className="w-[90px] shrink-0 md:w-[214px]">
              <Poster variation={state.variation} sizes="214px" />
              <p className="type-overline text-muted mt-[11px] md:mt-[13px]">
                <span className="md:hidden">
                  {release.ratio} {CHANNEL_FORMATS[id].split(" ")[0]}
                </span>
                <span className="hidden md:inline">
                  {release.ratio} / {release.size}
                </span>
              </p>
              <p className="type-overline text-ready mt-[11px] flex items-center gap-1.5 md:hidden">
                Alt text <Check />
              </p>
            </div>

            <div className="min-w-0 flex-1">
              <label
                htmlFor={captionId}
                className="type-overline text-muted hidden md:block"
              >
                The caption
              </label>
              {!editing && (
                <p className="type-body-compact wrap-anywhere whitespace-pre-wrap md:hidden">
                  {caption}
                </p>
              )}
              <textarea
                id={captionId}
                aria-label={`Caption for ${network.name}`}
                value={caption}
                onChange={(event) =>
                  dispatch({
                    type: "setCaption",
                    id,
                    value: event.target.value,
                  })
                }
                ref={captionField}
                aria-invalid={over}
                aria-describedby={countId}
                className={`bg-sheet type-body rounded-control block h-[240px] w-full resize-none px-3.5 py-[15px] md:mt-3 ${
                  editing ? "" : "max-md:hidden"
                }`}
              />
              <div className="mt-[11px] flex items-center justify-between md:mt-[17px]">
                <p
                  id={countId}
                  aria-live="polite"
                  className={`type-overline ${over ? "text-review" : "text-muted"} ${
                    editing ? "" : "max-md:hidden"
                  }`}
                >
                  {number.format(length)} /{" "}
                  {number.format(network.captionLimit)} characters
                </p>
                <button
                  type="button"
                  {...inert("Refining the caption")}
                  className="type-caption touch-target mr-6 hidden h-8 items-center gap-2.5 md:flex"
                >
                  Refine <Arrow />
                </button>
                <button
                  type="button"
                  aria-expanded={editing}
                  aria-controls={captionId}
                  onClick={toggleEditing}
                  className="type-caption text-muted flex h-11 items-center gap-2.5 md:hidden"
                >
                  {editing ? "Done" : "Edit caption"} <Arrow />
                </button>
              </div>
            </div>
          </div>

          <div className="border-rule mt-[19px] hidden border-t pt-[19px] md:block">
            <p className="type-overline text-muted">Accessibility / alt text</p>
            <p className="type-body-compact mt-3.5">
              {POSTER_ALT[state.variation]}
            </p>
          </div>

          <div aria-live="polite" className="type-caption mt-8 hidden md:block">
            {problems.length === 0 ? (
              <p className="text-ready flex items-center gap-3">
                <Check /> Ratio, caption &amp; accessibility checks passed
              </p>
            ) : (
              <ul className="text-review">
                {problems.map((problem) => (
                  <li key={problem}>{problem}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
