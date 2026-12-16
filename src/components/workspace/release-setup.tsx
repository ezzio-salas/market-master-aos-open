import { AppLink } from "@/components/shell/app-link";
import { Arrow } from "@/components/ui/arrow";
import type { AccountSummary } from "@/modules/accounts/service";
import { AccountList } from "./account-list";
import { Note, Section } from "./setup-state";

const linkClass = "type-caption mt-3 inline-flex h-11 items-center gap-2";

/**
 * The release desk, before there is anything to release: where a post could
 * go (the workspace's own accounts) and that nothing is waiting.
 */
export function ReleaseSetup({ accounts }: { accounts: AccountSummary[] }) {
  const connected = accounts.length > 0;
  return (
    <div className="mt-10">
      <Section
        id="destinations-heading"
        status={
          connected
            ? `${String(accounts.length).padStart(2, "0")} / connected`
            : "Nothing connected"
        }
        tone={connected ? "ready" : "review"}
        title="Destinations"
      >
        {connected ? (
          <AccountList accounts={accounts} />
        ) : (
          <Note>
            A release goes to the accounts connected to this workspace, and none
            is connected yet.
          </Note>
        )}
        <AppLink href="/accounts" className={linkClass}>
          {connected ? "Manage connections" : "Connect an account"} <Arrow />
        </AppLink>
      </Section>

      <Section
        id="release-heading"
        status="Nothing to release"
        title="The release"
      >
        <Note>
          A release starts from something made in Make. Nothing has been made in
          this workspace yet.
        </Note>
        <AppLink href="/make" className={linkClass}>
          Go to Make <Arrow />
        </AppLink>
      </Section>
    </div>
  );
}
