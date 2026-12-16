import "server-only";
import {
  ConnectError,
  type ConnectErrorCode,
  type ConnectProvider,
} from "@/integrations/social/connect/types";
import { verifyOAuthState } from "@/lib/oauth-state";
import { can } from "@/modules/identity/permissions";
import { roleIn } from "@/modules/identity/service";
import type { ConnectReturn } from "./connect-return";
import { saveConnectedAccounts } from "./service";

export type ConnectOutcome = (
  { ok: true; count: number } | { ok: false; code: ConnectErrorCode }
) & {
  /** The screen the connect was started from. Accounts when unknown. */
  returnTo: ConnectReturn;
};

/**
 * Everything the OAuth callback decides. The order matters: the state, the
 * person and their role are checked before anything the caller sent is acted
 * on, so a forged or unauthorized callback never causes an outbound request
 * or a write.
 */
export async function completeConnect(params: {
  provider: ConnectProvider;
  code: string | null;
  error: string | null;
  state: string | null;
  stateCookie: string | undefined;
  redirectUri: string;
  /** The signed-in person the callback arrived for. */
  userId: string;
}): Promise<ConnectOutcome> {
  const { provider, code, error, state, stateCookie, redirectUri, userId } =
    params;

  const binding = await verifyOAuthState(stateCookie, provider.id, state);
  // A connect belongs to the person who started it, in the workspace they
  // started it from, whichever workspace is active when the callback lands.
  if (!binding || binding.userId !== userId) {
    // Nothing in an unverified state is believed, including where to return.
    return { ok: false, code: "state", returnTo: "accounts" };
  }
  const { returnTo } = binding;
  // The owner pressed Cancel, or the provider refused the request.
  if (error || !code) return { ok: false, code: "denied", returnTo };

  // Read again here: the role may have changed since the start.
  const role = await roleIn(userId, binding.workspaceId);
  if (!role || !can(role, "accounts:manage")) {
    return { ok: false, code: "forbidden", returnTo };
  }

  try {
    const accounts = await provider.connect({ code, redirectUri });
    const count = await saveConnectedAccounts(
      binding.workspaceId,
      accounts,
      provider.networks,
    );
    return { ok: true, count, returnTo };
  } catch (caught) {
    if (caught instanceof ConnectError) {
      return { ok: false, code: caught.code, returnTo };
    }
    // Only the kind of error is logged: a database error's message can carry
    // the values being written.
    console.error(
      `Connecting ${provider.id} failed: ${caught instanceof Error ? caught.name : "unknown error"}`,
    );
    return { ok: false, code: "failed", returnTo };
  }
}
