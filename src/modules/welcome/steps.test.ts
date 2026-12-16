import { describe, expect, it } from "vitest";
import {
  STEPS,
  nextStep,
  parseStep,
  previousStep,
  stepHref,
  stepNumber,
  workspaceNotice,
} from "./steps";

describe("welcome steps", () => {
  it("run from the welcome to the summary", () => {
    expect(STEPS.map((step) => step.id)).toEqual([
      "start",
      "workspace",
      "accounts",
      "generation",
      "done",
    ]);
  });

  it("starts at the beginning for a missing or unknown step", () => {
    expect(parseStep(undefined)).toBe("start");
    expect(parseStep("accounts")).toBe("accounts");
    expect(parseStep(["generation", "done"])).toBe("generation");
    expect(parseStep("<script>")).toBe("start");
  });

  it("knows what comes before and after", () => {
    expect(previousStep("start")).toBeNull();
    expect(nextStep("start")).toBe("workspace");
    expect(previousStep("accounts")).toBe("workspace");
    expect(nextStep("generation")).toBe("done");
    expect(nextStep("done")).toBeNull();
  });

  it("numbers the steps for the reader", () => {
    expect(stepNumber("start")).toBe("01");
    expect(stepNumber("done")).toBe("05");
  });

  it("links to a step, with the first one at the bare path", () => {
    expect(stepHref("start")).toBe("/welcome");
    expect(stepHref("accounts")).toBe("/welcome?step=accounts");
  });

  it("has a fixed message for each workspace error and nothing else", () => {
    expect(workspaceNotice("name")).toContain("60 characters");
    expect(workspaceNotice("forbidden")).toContain("owner");
    expect(workspaceNotice(undefined)).toBeNull();
    expect(workspaceNotice("constructor")).toBeNull();
    expect(workspaceNotice("<script>")).toBeNull();
  });
});
