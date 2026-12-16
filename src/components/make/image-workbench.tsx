"use client";

import { useId, useState } from "react";
import { useDraft, useDraftNotice } from "@/components/draft/draft-provider";
import { Poster, VariationThumb } from "@/components/poster/poster";
import { useInert } from "@/components/shell/preview-note";
import { Arrow, Check } from "@/components/ui/arrow";
import { Button, ButtonLink } from "@/components/ui/button";
import { variationOf, type MakeMode } from "@/modules/draft/draft";
import { SAMPLE } from "@/modules/sample/data";
import { ActionBar, ModeTabs, PaneLabel, textAreaClass } from "./make-frame";

const { image } = SAMPLE;

function BriefPane({
  mode,
  onRegenerate,
}: {
  mode: MakeMode;
  onRegenerate: () => void;
}) {
  const { state, dispatch } = useDraft();
  const briefId = useId();

  return (
    <div className="desk:order-none desk:col-span-1 desk:block desk:min-h-[589px] order-3 col-span-2 hidden gap-6 md:grid md:grid-cols-2">
      <div>
        <PaneLabel>The input</PaneLabel>
        <ModeTabs mode={mode} className="mt-3" />
        <label htmlFor={briefId} className="mt-[22px] block">
          <PaneLabel>Your brief</PaneLabel>
        </label>
        <textarea
          id={briefId}
          value={state.brief}
          onChange={(event) =>
            dispatch({ type: "setBrief", value: event.target.value })
          }
          className={`${textAreaClass} mt-2.5 h-[164px]`}
        />
      </div>
      <div className="desk:mt-[21px] flex flex-col">
        <PaneLabel>Brand memory</PaneLabel>
        <div className="border-ink mt-3 border-t pt-[17px]">
          <p className="type-section-compact">{image.brand}</p>
          <p className="type-body-compact text-muted mt-2">{image.brandNote}</p>
        </div>
        <PaneLabel className="mt-7">Engine</PaneLabel>
        <p className="type-section-compact mt-2.5">{image.engine}</p>
        <p className="type-caption text-muted mt-[13px] whitespace-pre">
          {image.format}
          {"  ·  "}
          {image.variations.length} variations
        </p>
        <Button
          variant="secondary"
          onClick={onRegenerate}
          className="desk:mt-[31px] mt-6 w-full"
        >
          Regenerate · {image.regenerateCost} credits
        </Button>
      </div>
    </div>
  );
}

function Canvas() {
  const { state } = useDraft();
  const variation = variationOf(state);
  const inert = useInert();
  const tool = "touch-target focus-ring-paper flex h-11 items-center px-2";

  return (
    <div className="bg-well relative flex flex-col items-center px-3 pt-[18px] pb-[18px] md:min-h-[589px] md:px-4 md:pt-[47px] md:pb-4">
      <p className="type-overline text-muted absolute top-3 left-3 md:top-[15px] md:left-4">
        <span className="md:hidden">
          {variation.index} / {String(image.variations.length).padStart(2, "0")}
        </span>
        <span className="hidden md:inline">Canvas / 01</span>
      </p>
      <p className="type-overline text-muted absolute top-3 right-3 md:top-[15px] md:right-4">
        <span className="md:hidden">4:5</span>
        <span className="hidden md:inline">{image.size}</span>
      </p>
      <Poster
        variation={state.variation}
        className="w-[200px] max-w-full md:w-[340px]"
      />
      <div
        role="group"
        aria-label="Canvas tools"
        className="bg-ink text-paper rounded-control type-control mt-[30px] hidden h-12 w-[460px] max-w-full items-center px-3 md:flex"
      >
        <button
          type="button"
          {...inert("Zoom")}
          className={tool}
          aria-label="Zoom out"
        >
          −
        </button>
        <span className="px-2">100%</span>
        <button
          type="button"
          {...inert("Zoom")}
          className={tool}
          aria-label="Zoom in"
        >
          +
        </button>
        <span aria-hidden className="px-4">
          |
        </span>
        <button type="button" {...inert("Crop")} className={tool}>
          Crop
        </button>
        <button
          type="button"
          {...inert("Editing the text")}
          className={`${tool} ml-2`}
        >
          Edit text
        </button>
      </div>
      <div className="type-overline text-muted mt-auto hidden w-full justify-between pt-5 md:flex">
        <p>
          Variation {variation.index} / {variation.name}
        </p>
        <p>4:5</p>
      </div>
    </div>
  );
}

function VariationPicker() {
  const { state, dispatch } = useDraft();
  const name = useId();

  return (
    <fieldset>
      <legend className="type-overline text-muted max-md:sr-only">
        The output
      </legend>
      <div className="flex gap-2 md:mt-3 md:flex-col md:gap-3">
        {image.variations.map((item) => {
          const selected = item.id === state.variation;
          return (
            <label
              key={item.id}
              className={`has-[:focus-visible]:outline-ink rounded-chip relative flex h-11 flex-1 cursor-pointer items-center border px-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 md:h-[66px] md:flex-none md:rounded-none md:px-3 ${
                selected
                  ? "border-ink bg-tint"
                  : "border-rule bg-paper md:border-transparent"
              }`}
            >
              <input
                type="radio"
                name={name}
                checked={selected}
                onChange={() =>
                  dispatch({ type: "pickVariation", id: item.id })
                }
                className="sr-only"
              />
              <span className="type-overline normal-case md:hidden">
                {item.index} {item.shortName}
              </span>
              <VariationThumb
                variation={item.id}
                className="mr-4 -ml-1 hidden w-10 shrink-0 md:block"
              />
              <span className="hidden flex-1 md:block">
                <span className="type-body block">{item.name}</span>
                <span className="type-caption text-muted block">
                  {selected ? "Selected" : "View"}
                </span>
              </span>
              <span className="type-body mr-3 hidden md:block">
                {selected ? <Check /> : <Arrow />}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function CaptionPane() {
  const { state } = useDraft();
  const variation = variationOf(state);
  const inert = useInert();

  return (
    <div className="hidden flex-1 flex-col md:flex">
      <PaneLabel className="mt-[42px]">Suggested caption</PaneLabel>
      <p className="border-ink type-body mt-2.5 border-t pt-5 whitespace-pre-line">
        {variation.caption}
      </p>
      <p className="type-caption text-review mt-[37px]">{variation.hashtags}</p>
      <div className="mt-auto pt-6">
        <button
          type="button"
          {...inert("Refining the caption")}
          className="type-label flex h-11 items-center gap-3"
        >
          Refine caption <Arrow />
        </button>
        <p className="type-body-compact text-muted">
          Adapt tone in the next step.
        </p>
      </div>
    </div>
  );
}

/** Mobile: the brief as a summary row that opens into the full text area. */
function MobileBrief() {
  const { state, dispatch } = useDraft();
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="border-rule bg-sheet rounded-control flex min-h-[72px] w-full items-center gap-4 border px-[11px] py-2 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="type-overline text-muted block">Your brief</span>
          <span className="type-body-compact mt-[5px] line-clamp-2">
            {state.brief || "Add a brief."}
          </span>
        </span>
        <span className="type-section-compact mr-3">
          <Arrow bold className={open ? "rotate-90" : ""} />
        </span>
      </button>
      {open && (
        <div id={panelId} className="mt-2">
          <label className="sr-only" htmlFor={`${panelId}-text`}>
            Your brief
          </label>
          <textarea
            id={`${panelId}-text`}
            value={state.brief}
            onChange={(event) =>
              dispatch({ type: "setBrief", value: event.target.value })
            }
            className={`${textAreaClass} h-[140px]`}
          />
        </div>
      )}
    </div>
  );
}

export function ImageWorkbench({ mode }: { mode: MakeMode }) {
  const [notice, showNotice] = useDraftNotice();

  return (
    <>
      <div className="desk:grid-cols-[286px_minmax(0,1fr)_318px] desk:gap-8 mt-[13px] flex flex-col gap-3 md:mt-[31px] md:grid md:grid-cols-[minmax(0,1fr)_318px] md:gap-6">
        <BriefPane mode={mode} onRegenerate={showNotice} />
        <Canvas />
        <div className="flex flex-col">
          <VariationPicker />
          <CaptionPane />
        </div>
        <MobileBrief />
        <p className="type-overline text-muted flex justify-between md:hidden">
          <span>{image.engine}</span>
          <span>{image.regenerateCost} credits to regenerate</span>
        </p>
      </div>
      <ActionBar
        notice={
          notice
            ? "Preview only. Nothing was generated and no credits were used."
            : null
        }
        status={`${image.variations.length} variations ready`}
        note="Nothing goes live without your approval."
      >
        <ButtonLink
          href="/distribute"
          className="desk:w-[346px] w-full md:w-[300px]"
        >
          <span className="md:hidden">Use &amp; choose channels</span>
          <span className="hidden md:inline">Review &amp; choose channels</span>
          <Arrow />
        </ButtonLink>
      </ActionBar>
    </>
  );
}
