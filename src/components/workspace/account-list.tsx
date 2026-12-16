import { NETWORKS } from "@/config/networks";
import type { AccountSummary } from "@/modules/accounts/service";

/** The workspace's connected accounts, one per row. */
export function AccountList({ accounts }: { accounts: AccountSummary[] }) {
  return (
    <ul className="mt-5">
      {accounts.map((account) => (
        <li
          key={account.id}
          className="border-rule flex items-center justify-between gap-4 border-t py-3"
        >
          <span className="type-body min-w-0 truncate">{account.handle}</span>
          <span className="type-caption text-muted shrink-0">
            {NETWORKS[account.network].name}
          </span>
        </li>
      ))}
    </ul>
  );
}
