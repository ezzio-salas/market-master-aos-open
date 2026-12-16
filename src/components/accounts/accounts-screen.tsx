import { disconnect } from "@/app/(dashboard)/accounts/actions";
import { buttonClass } from "@/components/ui/button";
import { NETWORK_IDS, NETWORKS, type NetworkId } from "@/config/networks";
import type { Notice } from "@/modules/accounts/messages";
import type { AccountSummary } from "@/modules/accounts/service";

export type ProviderStatus = {
  id: string;
  name: string;
  networks: readonly NetworkId[];
  configured: boolean;
};

const date = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function AccountRow({
  account,
  canManage,
}: {
  account: AccountSummary;
  canManage: boolean;
}) {
  return (
    <li className="border-rule flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t py-3">
      <div className="min-w-0">
        <p className="type-body truncate">{account.handle}</p>
        <p className="type-caption text-muted">
          {NETWORKS[account.network].name} / connected{" "}
          {date.format(account.connectedAt)}
        </p>
      </div>
      {canManage && (
        <form action={disconnect}>
          <input type="hidden" name="accountId" value={account.id} />
          <button
            type="submit"
            aria-label={`Disconnect ${account.handle} on ${NETWORKS[account.network].name}`}
            className="type-label focus-ring flex h-11 items-center uppercase underline underline-offset-4"
          >
            Disconnect
          </button>
        </form>
      )}
    </li>
  );
}

function ProviderSection({
  provider,
  accounts,
  canManage,
}: {
  provider: ProviderStatus;
  accounts: AccountSummary[];
  canManage: boolean;
}) {
  const networks = provider.networks.map((id) => NETWORKS[id].name).join(" & ");
  const connected = accounts.length > 0;
  const status = !provider.configured
    ? { text: "Not configured", tone: "text-review" }
    : connected
      ? { text: `${accounts.length} connected`, tone: "text-ready" }
      : { text: "Ready to connect", tone: "text-muted" };

  return (
    <section
      aria-labelledby={`provider-${provider.id}`}
      className="border-ink border-t pt-4 pb-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className={`type-overline ${status.tone}`}>{status.text}</p>
          <h2 id={`provider-${provider.id}`} className="type-section mt-2">
            {networks}
          </h2>
          <p className="type-caption text-muted mt-1">
            Through one {provider.name} login
          </p>
        </div>
        {provider.configured && canManage && (
          // A plain link on purpose: this leaves the app for the provider,
          // which is a navigation, not a page of ours.
          <a
            href={`/api/oauth/${provider.id}/start`}
            className={buttonClass(connected ? "secondary" : "primary")}
          >
            {connected ? "Connect again" : `Connect ${provider.name}`}
          </a>
        )}
      </div>

      {!provider.configured && (
        <p className="type-body text-muted mt-4 max-w-prose">
          The {provider.name} app credentials are not in the environment yet.
          Once they are added in Vercel and the app is redeployed, a Connect
          button appears here.
        </p>
      )}

      {connected && (
        <>
          <ul className="mt-5">
            {accounts.map((account) => (
              <AccountRow
                key={account.id}
                account={account}
                canManage={canManage}
              />
            ))}
          </ul>
          <div className="border-rule border-t pt-3">
            <p className="type-caption text-muted max-w-prose">
              Disconnecting removes the account from this app. A Page and its
              Instagram account share one access token, which is deleted once
              both are disconnected. To withdraw the permission itself, also
              remove the app in your {provider.name} account settings.
            </p>
          </div>
        </>
      )}
    </section>
  );
}

export function AccountsScreen({
  providers,
  accounts,
  notice,
  canManage,
}: {
  providers: ProviderStatus[];
  accounts: AccountSummary[];
  notice: Notice | null;
  /** Whether this person's role may connect and disconnect accounts. */
  canManage: boolean;
}) {
  const covered = new Set(providers.flatMap((provider) => provider.networks));
  const pending = NETWORK_IDS.filter((id) => !covered.has(id));

  return (
    <div className="mt-10">
      {notice && (
        <p
          role="status"
          className={`type-body rounded-control mb-8 px-4 py-3 ${
            notice.tone === "ready"
              ? "bg-sheet text-ready border-ready border"
              : "bg-tint text-review"
          }`}
        >
          {notice.text}
        </p>
      )}

      {!canManage && (
        <p className="type-body text-muted mb-8 max-w-prose">
          You can see the accounts this workspace posts to. Connecting or
          disconnecting one is up to its owner or an admin.
        </p>
      )}

      {providers.map((provider) => (
        <ProviderSection
          key={provider.id}
          provider={provider}
          canManage={canManage}
          accounts={accounts.filter((account) =>
            provider.networks.includes(account.network),
          )}
        />
      ))}

      {pending.length > 0 && (
        <section
          aria-labelledby="pending-networks"
          className="border-ink border-t pt-4 pb-10"
        >
          <p className="type-overline text-muted">Not available yet</p>
          <h2 id="pending-networks" className="type-section mt-2">
            {pending.map((id) => NETWORKS[id].name).join(", ")}
          </h2>
          <p className="type-body text-muted mt-2 max-w-prose">
            Each of these is added one at a time, once its developer app exists,
            so it can be tested against the real service.
          </p>
        </section>
      )}
    </div>
  );
}
