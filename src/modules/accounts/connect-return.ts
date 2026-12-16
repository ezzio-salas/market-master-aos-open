/**
 * Where a connect ends up when the provider sends the person back. A connect
 * can be started from the Accounts screen or from the welcome tour; the
 * choice is one of these fixed names, never a URL from the request.
 */
export const CONNECT_RETURNS = ["accounts", "welcome"] as const;
export type ConnectReturn = (typeof CONNECT_RETURNS)[number];

const PATHS: Record<ConnectReturn, string> = {
  accounts: "/accounts",
  welcome: "/welcome?step=accounts",
};

/** The return a `?from=` value names. Anything unknown is Accounts. */
export function parseConnectReturn(value: unknown): ConnectReturn {
  return (CONNECT_RETURNS as readonly unknown[]).includes(value)
    ? (value as ConnectReturn)
    : "accounts";
}

/** The path to go back to, carrying a result such as `connected=2`. */
export function connectReturnPath(to: ConnectReturn, result?: string): string {
  const path = PATHS[to];
  if (!result) return path;
  return `${path}${path.includes("?") ? "&" : "?"}${result}`;
}
