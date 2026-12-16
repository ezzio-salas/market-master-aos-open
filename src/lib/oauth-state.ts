import { randomBytes } from "node:crypto";
import { sealData, unsealData } from "iron-session";
import { env } from "@/env";
import {
  parseConnectReturn,
  type ConnectReturn,
} from "@/modules/accounts/connect-return";
import { safeEqual } from "./crypto";

/**
 * The `state` value of an OAuth round trip. It is what proves the callback
 * belongs to a connect this browser started: without it, anyone could send
 * the owner a callback link carrying their own authorization code and have
 * their account attached to this workspace.
 *
 * The random value goes to the provider in the URL; a sealed copy, tied to
 * the provider, the person and the workspace they were in, stays in an
 * httpOnly cookie. The callback accepts only a
 * `state` that matches the cookie, and the cookie is cleared on first use.
 */

export const OAUTH_STATE_COOKIE = "mm_oauth_state";
export const OAUTH_STATE_TTL_SECONDS = 600;

/** Who started the connect, for which workspace, and from which screen. */
export type OAuthBinding = {
  userId: string;
  workspaceId: string;
  returnTo: ConnectReturn;
};

type SealedState = OAuthBinding & { provider: string; state: string };

export async function createOAuthState(
  provider: string,
  binding: Omit<OAuthBinding, "returnTo"> & { returnTo?: ConnectReturn },
): Promise<{ state: string; cookieValue: string }> {
  const state = randomBytes(32).toString("base64url");
  const sealed: SealedState = {
    provider,
    state,
    userId: binding.userId,
    workspaceId: binding.workspaceId,
    returnTo: binding.returnTo ?? "accounts",
  };
  const cookieValue = await sealData(sealed, {
    password: env().SESSION_SECRET,
    ttl: OAUTH_STATE_TTL_SECONDS,
  });
  return { state, cookieValue };
}

/**
 * The binding sealed at the start, or null when the callback does not belong
 * to a connect this browser started. The caller still has to check that the
 * person is the one who started it and may still connect accounts there.
 */
export async function verifyOAuthState(
  cookieValue: string | undefined,
  provider: string,
  state: string | null,
): Promise<OAuthBinding | null> {
  if (!cookieValue || !state) return null;
  try {
    const sealed = await unsealData<Partial<SealedState>>(cookieValue, {
      password: env().SESSION_SECRET,
      ttl: OAUTH_STATE_TTL_SECONDS,
    });
    if (
      typeof sealed.state !== "string" ||
      typeof sealed.userId !== "string" ||
      typeof sealed.workspaceId !== "string" ||
      sealed.provider !== provider ||
      !safeEqual(sealed.state, state)
    ) {
      return null;
    }
    return {
      userId: sealed.userId,
      workspaceId: sealed.workspaceId,
      returnTo: parseConnectReturn(sealed.returnTo),
    };
  } catch {
    return null;
  }
}
