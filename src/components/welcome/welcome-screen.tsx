import type { ReactNode } from "react";
import {
  finishWelcome,
  saveWorkspaceName,
} from "@/app/(dashboard)/welcome/actions";
import type { ProviderStatus } from "@/components/accounts/accounts-screen";
import { AppLink } from "@/components/shell/app-link";
import { Arrow } from "@/components/ui/arrow";
import { Button, ButtonLink, buttonClass } from "@/components/ui/button";
import { AccountList } from "@/components/workspace/account-list";
import type { GenerationProvider } from "@/components/workspace/make-setup";
import { NETWORK_IDS, NETWORKS } from "@/config/networks";
import type { Notice } from "@/modules/accounts/messages";
import type { AccountSummary } from "@/modules/accounts/service";
import {
  STEPS,
  WORKSPACE_NAME_MAX,
  nextStep,
  previousStep,
  stepHref,
  stepNumber,
  type StepId,
} from "@/modules/welcome/steps";

export type WelcomeProps = {
  step: StepId;
  /** What to call the person, when Auth0 gave a name. */
  person: string | null;
  workspaceName: string;
  /** Whether this person's role may rename the workspace. */
  canRename: boolean;
  /** Whether this person's role may connect accounts. */
  canConnect: boolean;
  providers: ProviderStatus[];
  accounts: AccountSummary[];
  generation: GenerationProvider[];
  /** The result of a connect that came back to the tour. */
  connectNotice: Notice | null;
  /** Why the workspace name was not saved. */
  workspaceError: string | null;
};

const bodyClass = "type-body text-muted mt-4 max-w-prose";
const rowClass =
  "border-rule flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t py-3";

function Progress({ step }: { step: StepId }) {
  return (
    <nav aria-label="Welcome tour steps">
      <ol className="type-overline flex flex-wrap gap-x-6 gap-y-2">
        {STEPS.map(({ id, label }) => (
          <li key={id}>
            <AppLink
              href={stepHref(id)}
              aria-current={id === step ? "step" : undefined}
              className={`inline-flex h-11 items-center gap-2 ${
                id === step
                  ? "text-ink underline underline-offset-4"
                  : "text-muted"
              }`}
            >
              <span aria-hidden>{stepNumber(id)}</span> {label}
            </AppLink>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function Start({ person }: Pick<WelcomeProps, "person">) {
  return (
    <>
      <h1 className="type-display desk:text-[72px] text-[45px] md:text-[56px]">
        Welcome{person ? `, ${person}` : ""}.
      </h1>
      <p className={bodyClass}>
        AOS takes one idea to every feed: make it, review it, and schedule it to
        the accounts you choose. This short tour sets up your workspace so there
        is somewhere for that work to go.
      </p>
      <p className={bodyClass}>
        Every step can be skipped, and you can reopen the tour from the
        workspace menu.
      </p>
      <AppLink
        href="/demo"
        className="type-caption mt-3 inline-flex h-11 items-center gap-2"
      >
        See a finished example in the demo <Arrow />
      </AppLink>
    </>
  );
}

function Workspace({
  workspaceName,
  canRename,
  workspaceError,
}: Pick<WelcomeProps, "workspaceName" | "canRename" | "workspaceError">) {
  return (
    <>
      <h1 className="type-display desk:text-[72px] text-[45px] md:text-[56px]">
        Name your workspace.
      </h1>
      <p className={bodyClass}>
        A workspace holds your connected accounts and everything you make. Its
        name shows at the top of every screen.
      </p>
      {canRename ? (
        <form action={saveWorkspaceName} className="mt-6 max-w-md">
          <label htmlFor="workspace-name" className="type-label block">
            Workspace name
          </label>
          <input
            id="workspace-name"
            name="name"
            type="text"
            required
            maxLength={WORKSPACE_NAME_MAX}
            defaultValue={workspaceName}
            autoComplete="organization"
            aria-describedby={workspaceError ? "workspace-error" : undefined}
            aria-invalid={workspaceError ? true : undefined}
            className="border-ink bg-paper type-body rounded-control focus-ring mt-2 h-12 w-full border px-3"
          />
          {workspaceError && (
            <p
              id="workspace-error"
              role="alert"
              className="type-caption text-review mt-2"
            >
              {workspaceError}
            </p>
          )}
          <Button type="submit" className="mt-4">
            Save and continue <Arrow />
          </Button>
        </form>
      ) : (
        <p className={bodyClass}>
          This workspace is called{" "}
          <span className="text-ink">{workspaceName}</span>. Only its owner can
          rename it.
        </p>
      )}
    </>
  );
}

function Accounts({
  providers,
  accounts,
  canConnect,
  connectNotice,
}: Pick<
  WelcomeProps,
  "providers" | "accounts" | "canConnect" | "connectNotice"
>) {
  const covered = new Set(providers.flatMap((provider) => provider.networks));
  const pending = NETWORK_IDS.filter((id) => !covered.has(id));

  return (
    <>
      <h1 className="type-display desk:text-[72px] text-[45px] md:text-[56px]">
        Connect your accounts.
      </h1>
      <p className={bodyClass}>
        These are the social accounts this workspace can post to. Access tokens
        are encrypted before they are stored and are never shown.
      </p>
      {connectNotice && (
        <p
          role="status"
          className={`type-body rounded-control mt-6 px-4 py-3 ${
            connectNotice.tone === "ready"
              ? "bg-sheet text-ready border-ready border"
              : "bg-tint text-review"
          }`}
        >
          {connectNotice.text}
        </p>
      )}
      {!canConnect && (
        <p className={bodyClass}>
          Connecting an account is up to this workspace&rsquo;s owner or an
          admin. Ask one of them, then carry on.
        </p>
      )}

      <ul className="mt-6">
        {providers.map((provider) => {
          const connected = accounts.filter((account) =>
            provider.networks.includes(account.network),
          );
          const status = !provider.configured
            ? { text: "Not set up on this install", tone: "text-review" }
            : connected.length > 0
              ? { text: `${connected.length} connected`, tone: "text-ready" }
              : { text: "Ready to connect", tone: "text-muted" };
          return (
            <li key={provider.id} className={rowClass}>
              <div className="min-w-0">
                <p className={`type-overline ${status.tone}`}>{status.text}</p>
                <p className="type-body mt-1">
                  {provider.networks.map((id) => NETWORKS[id].name).join(" & ")}
                </p>
                <p className="type-caption text-muted">
                  Through one {provider.name} login
                </p>
              </div>
              {provider.configured && canConnect && (
                // A plain link on purpose: this leaves the app for the
                // provider. `from=welcome` brings the person back here.
                <a
                  href={`/api/oauth/${provider.id}/start?from=welcome`}
                  className={buttonClass(
                    connected.length > 0 ? "secondary" : "primary",
                  )}
                >
                  {connected.length > 0
                    ? "Connect again"
                    : `Connect ${provider.name}`}
                </a>
              )}
            </li>
          );
        })}
        {pending.length > 0 && (
          <li className={rowClass}>
            <div className="min-w-0">
              <p className="type-overline text-muted">Not available yet</p>
              <p className="type-body mt-1">
                {pending.map((id) => NETWORKS[id].name).join(", ")}
              </p>
            </div>
          </li>
        )}
      </ul>

      {accounts.length > 0 && <AccountList accounts={accounts} />}
    </>
  );
}

function Generation({ generation }: Pick<WelcomeProps, "generation">) {
  return (
    <>
      <h1 className="type-display desk:text-[72px] text-[45px] md:text-[56px]">
        Generation.
      </h1>
      <p className={bodyClass}>
        AOS will make images and short films from a brief. That is not connected
        yet, so there is nothing to set up on this step today.
      </p>
      <ul className="mt-6">
        {generation.map((provider) => (
          <li key={provider.id} className={rowClass}>
            <div className="min-w-0">
              <p className="type-body truncate">{provider.name}</p>
              <p className="type-caption text-muted">
                {provider.supports.join(" & ")}
              </p>
            </div>
            <p className="type-overline text-muted">Not available yet</p>
          </li>
        ))}
      </ul>
    </>
  );
}

function Done({
  workspaceName,
  accounts,
}: Pick<WelcomeProps, "workspaceName" | "accounts">) {
  const connected = accounts.length > 0;
  const rows: { label: string; value: string; tone: string }[] = [
    { label: "Workspace", value: workspaceName, tone: "text-ready" },
    {
      label: "Accounts",
      value: connected
        ? `${accounts.length} connected`
        : "None yet. Connect one any time from Accounts.",
      tone: connected ? "text-ready" : "text-review",
    },
    { label: "Generation", value: "Not available yet", tone: "text-muted" },
  ];

  return (
    <>
      <h1 className="type-display desk:text-[72px] text-[45px] md:text-[56px]">
        {connected ? "You are set." : "Almost there."}
      </h1>
      <p className={bodyClass}>
        {connected
          ? "Your workspace has somewhere to post. The desk shows what is connected and what is queued."
          : "Your workspace is ready, but it has nowhere to post until an account is connected. The desk will keep saying so."}
      </p>
      <dl className="mt-6">
        {rows.map((row) => (
          <div key={row.label} className={rowClass}>
            <dt className="type-overline text-muted">{row.label}</dt>
            <dd className={`type-body ${row.tone}`}>{row.value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

/**
 * The welcome tour, one step at a time. Everything it shows is the
 * workspace's real state; it stores nothing itself except, at the end, that
 * the person has been through it.
 */
export function WelcomeScreen(props: WelcomeProps) {
  const { step } = props;
  const back = previousStep(step);
  const next = nextStep(step);

  const content: Record<StepId, ReactNode> = {
    start: <Start person={props.person} />,
    workspace: (
      <Workspace
        workspaceName={props.workspaceName}
        canRename={props.canRename}
        workspaceError={props.workspaceError}
      />
    ),
    accounts: (
      <Accounts
        providers={props.providers}
        accounts={props.accounts}
        canConnect={props.canConnect}
        connectNotice={props.connectNotice}
      />
    ),
    generation: <Generation generation={props.generation} />,
    done: (
      <Done workspaceName={props.workspaceName} accounts={props.accounts} />
    ),
  };

  return (
    <div className="pt-5">
      <Progress step={step} />
      <div className="border-ink mt-2 border-t pt-8 pb-8">{content[step]}</div>

      <div className="border-ink flex flex-wrap items-center gap-x-6 gap-y-3 border-t pt-4 pb-10">
        {back && (
          <ButtonLink href={stepHref(back)} variant="secondary">
            Back
          </ButtonLink>
        )}
        {next ? (
          <>
            <ButtonLink
              href={stepHref(next)}
              variant={
                step === "workspace" && props.canRename
                  ? "secondary"
                  : "primary"
              }
            >
              {step === "workspace" && props.canRename
                ? "Keep this name"
                : "Continue"}{" "}
              <Arrow />
            </ButtonLink>
            <form action={finishWelcome} className="ml-auto">
              <button
                type="submit"
                className="type-label focus-ring flex h-11 items-center uppercase underline underline-offset-4"
              >
                Skip the tour
              </button>
            </form>
          </>
        ) : (
          <form action={finishWelcome}>
            <Button type="submit">
              Go to the desk <Arrow />
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
