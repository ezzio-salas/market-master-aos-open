/**
 * The welcome tour: the short walk from a first sign-in to a workspace that
 * can post. The step is in the URL, so the tour can be left and reopened at
 * any point; only "finished or skipped" is stored, per person.
 */
export const STEPS = [
  { id: "start", label: "Welcome" },
  { id: "workspace", label: "Workspace" },
  { id: "accounts", label: "Accounts" },
  { id: "generation", label: "Generation" },
  { id: "done", label: "Ready" },
] as const;

export type StepId = (typeof STEPS)[number]["id"];

const index = (step: StepId) => STEPS.findIndex((item) => item.id === step);

/** The step a `?step=` value names. Anything else is the first step. */
export function parseStep(value: string | string[] | undefined): StepId {
  const wanted = Array.isArray(value) ? value[0] : value;
  return STEPS.find((step) => step.id === wanted)?.id ?? "start";
}

export function nextStep(step: StepId): StepId | null {
  return STEPS[index(step) + 1]?.id ?? null;
}

export function previousStep(step: StepId): StepId | null {
  return STEPS[index(step) - 1]?.id ?? null;
}

export function stepNumber(step: StepId): string {
  return String(index(step) + 1).padStart(2, "0");
}

export function stepHref(step: StepId): string {
  return step === "start" ? "/welcome" : `/welcome?step=${step}`;
}

/** The longest workspace name the tour accepts. */
export const WORKSPACE_NAME_MAX = 60;

const WORKSPACE_ERRORS: Record<string, string> = {
  name: `Give the workspace a name of up to ${WORKSPACE_NAME_MAX} characters.`,
  forbidden: "Only the workspace's owner can rename it.",
};

/** The fixed message for a `?error=` code on the workspace step, or null. */
export function workspaceNotice(code: string | undefined): string | null {
  return code && Object.hasOwn(WORKSPACE_ERRORS, code)
    ? WORKSPACE_ERRORS[code]
    : null;
}
