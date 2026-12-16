import { NETWORK_IDS, NETWORKS, type NetworkId } from "@/config/networks";
import { NotImplementedError } from "../errors";
import type { SocialAdapter } from "./types";

function stubAdapter(network: NetworkId): SocialAdapter {
  const fail = (action: string): never => {
    throw new NotImplementedError(`${NETWORKS[network].name} ${action}`);
  };
  return {
    network,
    refreshTokens: async () => fail("token refresh"),
    publish: async () => fail("publishing"),
  };
}

/**
 * Every network starts as a stub. To bring one online, add
 * `./adapters/<network>.ts` implementing SocialAdapter and register it here.
 */
const adapters: Record<NetworkId, SocialAdapter> = Object.fromEntries(
  NETWORK_IDS.map((network) => [network, stubAdapter(network)]),
) as Record<NetworkId, SocialAdapter>;

export function getSocialAdapter(network: NetworkId): SocialAdapter {
  return adapters[network];
}
