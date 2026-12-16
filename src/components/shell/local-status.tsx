"use client";

import { useSyncExternalStore } from "react";
import { statusLine } from "@/modules/workspace/status";

const subscribe = () => () => {};

/**
 * Today's date and a greeting, from the reader's clock. The server does not
 * know their time zone, so it renders nothing and the browser fills this in.
 */
export function LocalStatus({ name }: { name: string | null }) {
  const line = useSyncExternalStore(
    subscribe,
    () => statusLine(new Date(), name),
    () => null,
  );
  return line;
}
