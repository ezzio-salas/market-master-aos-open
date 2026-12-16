import { AppLink } from "@/components/shell/app-link";
import { Arrow } from "@/components/ui/arrow";
import { ButtonLink } from "@/components/ui/button";
import { NETWORKS } from "@/config/networks";
import type { AccountSummary } from "@/modules/accounts/service";
import type { QueueEntry } from "@/modules/publishing/queue";
import { AccountList } from "./account-list";
import { Note, Section } from "./setup-state";

const when = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "UTC",
});

const linkClass = "type-caption mt-3 inline-flex h-11 items-center gap-2";

function Patchbay({ accounts }: { accounts: AccountSummary[] }) {
  const connected = accounts.length > 0;
  return (
    <Section
      id="patchbay-heading"
      status={
        connected
          ? `${String(accounts.length).padStart(2, "0")} / online`
          : "Nothing connected"
      }
      tone={connected ? "ready" : "review"}
      title="The patchbay"
    >
      {connected ? (
        <AccountList accounts={accounts} />
      ) : (
        <Note>
          No social account is connected to this workspace yet, so there is
          nowhere to post.
        </Note>
      )}
      <AppLink href="/accounts" className={linkClass}>
        {connected ? "Manage connections" : "Connect an account"} <Arrow />
      </AppLink>
    </Section>
  );
}

function Queue({
  queue,
  connected,
}: {
  queue: QueueEntry[];
  connected: boolean;
}) {
  return (
    <Section
      id="queue-heading"
      status={
        queue.length > 0
          ? `${String(queue.length).padStart(2, "0")} / waiting`
          : "Nothing queued"
      }
      title="The queue"
    >
      {queue.length > 0 ? (
        <ul className="mt-5">
          {queue.map((entry) => (
            <li key={entry.id} className="border-rule border-t py-3">
              <p
                className={`type-overline ${entry.status === "scheduled" ? "text-ready" : "text-review"}`}
              >
                {entry.status === "scheduled" && entry.scheduledAt
                  ? `Scheduled / ${when.format(entry.scheduledAt)} UTC`
                  : "Draft"}
              </p>
              <p className="type-body mt-1 truncate">
                {entry.caption.trim() || "Post without a caption"}
              </p>
              <p className="type-caption text-muted mt-1">
                {NETWORKS[entry.network].name} / {entry.handle}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <Note>
          {connected
            ? "Posts you schedule appear here until they go out."
            : "Once an account is connected, posts you schedule appear here until they go out."}
        </Note>
      )}
    </Section>
  );
}

function Signal() {
  return (
    <Section id="signal-heading" status="No figures yet" title="The signal">
      <Note>
        Followers, reach and engagement are not collected yet, so there are no
        figures to show. Nothing on this desk is estimated.
      </Note>
    </Section>
  );
}

/**
 * The three parts of the signed-in desk. Everything shown comes from the
 * workspace's own rows; where there are none, the part says what is missing.
 */
export function DeskSections({
  accounts,
  queue,
}: {
  accounts: AccountSummary[];
  queue: QueueEntry[];
}) {
  return (
    <div className="desk:grid-cols-3 mt-10 grid gap-x-8">
      <Patchbay accounts={accounts} />
      <Queue queue={queue} connected={accounts.length > 0} />
      <Signal />
    </div>
  );
}

/** The top of the desk: the one next step, which depends on what exists. */
export function DeskLead({ connected }: { connected: boolean }) {
  return (
    <div className="desk:pt-6 flex flex-wrap items-start justify-between gap-x-8 gap-y-5 pt-[19px] md:pt-[22px]">
      <div>
        <h1 className="type-display desk:text-[72px] text-[46px] md:text-[56px]">
          Own your signal.
        </h1>
        <p className="type-body text-muted desk:mt-[18px] mt-3 ml-0.5 max-w-prose">
          {connected
            ? "Everything you make. Everywhere it goes."
            : "Start by connecting the accounts this workspace posts to."}
        </p>
      </div>
      <div className="desk:mt-[27px]">
        {connected ? (
          <ButtonLink href="/make" className="w-[276px]">
            <span aria-hidden>+</span> Make something
          </ButtonLink>
        ) : (
          <ButtonLink href="/accounts" className="w-[276px]">
            Connect an account <Arrow />
          </ButtonLink>
        )}
      </div>
    </div>
  );
}
