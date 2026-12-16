import "server-only";
import { env } from "@/env";
import { createMetaProvider } from "./meta";
import type { ConnectProvider } from "./types";

/**
 * Built per call so each provider reads its credentials from the validated
 * environment at the moment it is used. To add a provider, implement
 * `ConnectProvider` next to `meta.ts` and list it here.
 */
export function listConnectProviders(): ConnectProvider[] {
  const { META_APP_ID, META_APP_SECRET } = env();
  return [
    createMetaProvider({ appId: META_APP_ID, appSecret: META_APP_SECRET }),
  ];
}

export function getConnectProvider(id: string): ConnectProvider | undefined {
  return listConnectProviders().find((provider) => provider.id === id);
}
