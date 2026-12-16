import {
  CONNECT_ERROR_CODES,
  type ConnectErrorCode,
} from "@/integrations/social/connect/types";

export type Notice = { tone: "ready" | "review"; text: string };

const ERRORS: Record<ConnectErrorCode, string> = {
  denied: "Nothing was connected. Access was not granted.",
  state:
    "That connection attempt could not be verified, so nothing was connected. Start again from this page.",
  not_configured:
    "This network is not set up yet. Its app credentials are missing from the environment.",
  forbidden:
    "Your role in this workspace cannot connect or disconnect accounts. Ask its owner or an admin.",
  no_accounts:
    "Access was granted, but no Pages came back. Check that you chose at least one Page, and that you have full control of it.",
  upstream:
    "The network did not answer as expected, so nothing was connected. Try again in a minute.",
  failed: "Something went wrong on our side, so nothing was connected.",
};

/**
 * The message for the result codes the OAuth callback puts in the URL. The
 * text is always chosen from this file: a value that is not a known code is
 * never shown.
 */
export function noticeFor(params: {
  connected?: string;
  disconnected?: string;
  error?: string;
}): Notice | null {
  if (params.error !== undefined) {
    const code = (CONNECT_ERROR_CODES as readonly string[]).includes(
      params.error,
    )
      ? (params.error as ConnectErrorCode)
      : "failed";
    return { tone: "review", text: ERRORS[code] };
  }
  if (params.connected !== undefined) {
    if (!/^\d{1,3}$/.test(params.connected)) return null;
    const count = Number(params.connected);
    if (count === 0) return null;
    return {
      tone: "ready",
      text:
        count === 1 ? "1 account connected." : `${count} accounts connected.`,
    };
  }
  if (params.disconnected !== undefined) {
    return {
      tone: "ready",
      text: "Account disconnected and removed from this app.",
    };
  }
  return null;
}
