import "server-only";
import { redirect } from "next/navigation";
import { requireSession, type Session } from "@/lib/auth";

/**
 * For the desk, where a sign-in lands: a person who has not been through the
 * welcome tour is sent to it. Other screens stay reachable, and finishing or
 * skipping the tour ends this for good.
 */
export async function requireWelcomed(): Promise<Session> {
  const session = await requireSession();
  if (!session.welcomed) redirect("/welcome");
  return session;
}
