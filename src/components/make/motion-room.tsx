"use client";

import { useId, useState } from "react";
import { useDraft, useDraftNotice } from "@/components/draft/draft-provider";
import { FilmFrame, SceneStill } from "@/components/poster/film-frame";
import { useInert } from "@/components/shell/preview-note";
import { Arrow } from "@/components/ui/arrow";
import { Button } from "@/components/ui/button";
import type { MakeMode } from "@/modules/draft/draft";
import { SAMPLE } from "@/modules/sample/data";
import { ActionBar, ModeTabs, PaneLabel, textAreaClass } from "./make-frame";

const { film, credits } = SAMPLE;

function DirectionField({ className }: { className: string }) {
  const { state, dispatch } = useDraft();
  const id = useId();
  return (
    <>
      <label htmlFor={id}>
        <PaneLabel>The direction</PaneLabel>
      </label>
      <textarea
        id={id}
        value={state.direction}
        onChange={(event) =>
          dispatch({ type: "setDirection", value: event.target.value })
        }
        className={`${textAreaClass} ${className}`}
      />
    </>
  );
}

function DirectorPane({ mode }: { mode: MakeMode }) {
  const inert = useInert();
  return (
    <div className="desk:order-none desk:col-span-1 desk:block desk:min-h-[589px] order-3 col-span-2 hidden gap-6 md:grid md:grid-cols-2">
      <div>
        {/* Not in the Motion room frame: added so there is a way back to Image. */}
        <ModeTabs mode={mode} className="mb-[22px]" />
        <DirectionField className="mt-3 h-[152px]" />
      </div>
      <div className="desk:mt-[25px] flex flex-col">
        <PaneLabel>The production line</PaneLabel>
        <ol className="border-ink mt-2.5 border-t">
          {film.line.map((step) => (
            <li
              key={step.name}
              className="border-rule flex gap-[22px] border-b py-[17px] last:border-b-0"
            >
              <span className="type-section text-review mt-[3px] w-[30px]">
                {step.index}
              </span>
              <span>
                <span className="type-section-compact block">{step.name}</span>
                <span className="type-body-compact text-muted mt-[5px] block">
                  {step.role.split(" → ").map((part, index) => (
                    <span key={part}>
                      {index > 0 && <Arrow className="mx-1.5" />}
                      {part}
                    </span>
                  ))}
                </span>
              </span>
            </li>
          ))}
        </ol>
        <p className="type-caption mt-[18px] uppercase">{film.format}</p>
        {film.notes.map((note) => (
          <p
            key={note}
            className="type-body-compact text-muted mt-[5px] first-of-type:mt-[17px]"
          >
            {note}
          </p>
        ))}
        <Button
          variant="secondary"
          {...inert("Editing production settings")}
          className="desk:mt-[35px] mt-6 w-full"
        >
          Edit production settings
        </Button>
      </div>
    </div>
  );
}

function Monitor() {
  const { state, dispatch } = useDraft();
  const scene =
    film.scenes.find((item) => item.id === state.scene) ?? film.scenes[0];
  const name = useId();

  return (
    <div className="bg-ink text-paper relative flex flex-col px-3 pt-[26px] pb-3 md:min-h-[589px] md:px-5 md:pt-12 md:pb-5">
      <p className="type-overline absolute top-3 left-3 md:top-[15px] md:left-4">
        <span className="md:hidden">{scene.index} / Demo still</span>
        <span className="hidden md:inline">Monitor / 01</span>
      </p>
      <p className="type-overline absolute top-[15px] right-4 hidden md:block">
        {film.size}
      </p>
      <FilmFrame
        scene={state.scene}
        className="w-[118px] self-center md:w-[198px]"
      />
      <div className="mt-[21px] flex items-center justify-between">
        <p className="type-caption md:type-label whitespace-pre uppercase">
          Still {scene.playhead} / {film.duration}
        </p>
        <p className="type-overline">Scene mockup</p>
      </div>
      {/* Where the chosen still sits in the 12 seconds. Not a player. */}
      <div
        aria-hidden
        className="bg-muted relative mt-[9px] hidden h-0.5 md:block"
      >
        <div
          className="bg-signal absolute inset-y-0 left-0"
          style={{ width: `${(scene.second / film.seconds) * 100}%` }}
        />
        <div
          className="bg-signal absolute -top-1 h-2.5 w-0.5"
          style={{ left: `${(scene.second / film.seconds) * 100}%` }}
        />
      </div>
      <fieldset className="border-muted mt-[9px] hidden border-t pt-5 md:block">
        <legend className="sr-only">Scene shown in the monitor</legend>
        <div className="grid grid-cols-3 gap-2.5">
          {film.scenes.map((item) => {
            const selected = item.id === state.scene;
            return (
              <label
                key={item.id}
                className={`has-[:focus-visible]:outline-paper bg-ink flex h-[89px] cursor-pointer flex-col border has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${
                  selected ? "border-signal ring-signal ring-1" : "border-muted"
                }`}
              >
                <input
                  type="radio"
                  name={name}
                  checked={selected}
                  onChange={() => dispatch({ type: "pickScene", id: item.id })}
                  className="sr-only"
                />
                <SceneStill
                  scene={item.id}
                  sizes="216px"
                  className="min-h-0 flex-1"
                />
                <span className="type-overline text-sheet desk:h-[29px] desk:flex-row desk:items-center desk:gap-4 desk:py-0 flex shrink-0 flex-col px-2 py-1.5 whitespace-nowrap">
                  <span>
                    {item.index} {item.name}
                  </span>
                  <span className="normal-case">{item.shortRange}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

function ScenePlan() {
  return (
    <div className="hidden flex-1 flex-col md:flex">
      <PaneLabel>The scene plan</PaneLabel>
      <ol className="border-ink mt-[13px] border-t">
        {film.scenes.map((item) => (
          <li
            key={item.id}
            className="border-rule flex min-h-[126px] gap-[26px] border-b pt-3 last:border-b-0"
          >
            <span className="type-caption text-review mt-[5px]">
              {item.index}
            </span>
            <span>
              <span className="type-section-compact block">{item.name}</span>
              <span className="type-body-compact mt-3.5 block">
                {item.plan}
              </span>
            </span>
          </li>
        ))}
      </ol>
      <div className="bg-tint mt-auto min-h-[154px] px-4 pt-[15px] pb-5">
        <p className="type-overline">Before the cameras roll</p>
        <p className="type-section mt-[13px]">{film.cost} credits</p>
        <p className="type-body-compact mt-[19px]">
          {credits.available} available · estimated {film.estimate}
          <br />
          Review every clip before publishing.
        </p>
      </div>
    </div>
  );
}

/** Mobile: scene rows, with "Edit script" opening the direction and full plan. */
function MobileScenes() {
  const { state, dispatch } = useDraft();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const name = useId();

  return (
    <div className="md:hidden">
      <div className="mt-2 flex items-center justify-between">
        <h2 className="type-section-compact">The scene plan</h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen(!open)}
          className="type-overline text-muted flex h-11 items-center gap-1.5"
        >
          Edit script <Arrow className={open ? "rotate-90" : ""} />
        </button>
      </div>
      {open && (
        <div id={panelId} className="mb-3">
          <DirectionField className="mt-2 h-[132px]" />
        </div>
      )}
      <fieldset>
        <legend className="sr-only">Scene shown in the storyboard</legend>
        <div className="flex flex-col gap-[3px]">
          {film.scenes.map((item) => {
            const selected = item.id === state.scene;
            return (
              <label
                key={item.id}
                className={`has-[:focus-visible]:outline-ink rounded-chip flex min-h-11 cursor-pointer gap-[17px] border px-2 py-0.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${
                  selected ? "border-ink bg-tint" : "border-transparent"
                }`}
              >
                <input
                  type="radio"
                  name={name}
                  checked={selected}
                  onChange={() => dispatch({ type: "pickScene", id: item.id })}
                  className="sr-only"
                />
                <SceneStill
                  scene={item.id}
                  sizes="32px"
                  className="mt-1 h-9 w-8 shrink-0"
                />
                <span className="min-w-0 flex-1">
                  <span className="type-body-compact block">{item.name}</span>
                  <span className="type-caption text-muted block">
                    {open ? item.plan : item.short}
                  </span>
                </span>
                <span className="type-overline text-muted mt-1 w-11 normal-case">
                  {item.shortRange}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <p className="type-overline text-muted mt-3">
        {film.cost} credits / {credits.available} available / est.{" "}
        {film.estimate}
      </p>
    </div>
  );
}

export function MotionRoom({ mode }: { mode: MakeMode }) {
  const [notice, showNotice] = useDraftNotice();

  return (
    <>
      <div className="desk:grid-cols-[286px_minmax(0,1fr)_318px] desk:gap-8 mt-[13px] flex flex-col gap-3 md:mt-[31px] md:grid md:grid-cols-[minmax(0,1fr)_318px] md:gap-6">
        <DirectorPane mode={mode} />
        <Monitor />
        <ScenePlan />
        <MobileScenes />
      </div>
      <ActionBar
        notice={
          notice
            ? "Preview only. Nothing was generated and no credits were used."
            : null
        }
        status={`${film.scenes.length} scenes / ready to generate`}
        note="Your approval comes before the render."
      >
        <Button
          onClick={showNotice}
          className="desk:w-[346px] w-full md:w-[300px]"
        >
          Generate film · {film.cost} credits <Arrow />
        </Button>
      </ActionBar>
    </>
  );
}
