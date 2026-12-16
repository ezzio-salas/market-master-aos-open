import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { AccountSummary } from "@/modules/accounts/service";
import type { QueueEntry } from "@/modules/publishing/queue";
import { DeskLead, DeskSections } from "./workspace-desk";

const text = (html: string) =>
  html
    .replace(/<!--.*?-->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");

const account: AccountSummary = {
  id: "a1",
  network: "instagram",
  handle: "@ada.makes",
  connectedAt: new Date("2026-11-29T10:00:00Z"),
};

const scheduled: QueueEntry = {
  id: "q1",
  caption: "Opening night",
  network: "instagram",
  handle: "@ada.makes",
  status: "scheduled",
  scheduledAt: new Date("2026-12-01T15:30:00Z"),
};

describe("the desk with nothing connected", () => {
  const page = text(
    renderToStaticMarkup(
      <>
        <DeskLead connected={false} />
        <DeskSections accounts={[]} queue={[]} />
      </>,
    ),
  );

  it("says so and points to Accounts", () => {
    expect(page).toContain("Nothing connected");
    expect(page).toContain("Connect an account");
    expect(page).toContain("Nothing queued");
    expect(page).toContain("No figures yet");
  });

  it("shows no figure at all", () => {
    expect(page).not.toMatch(/\d/);
  });

  it("links the next step to the accounts screen", () => {
    const html = renderToStaticMarkup(<DeskLead connected={false} />);
    expect(html).toContain('href="/accounts"');
    expect(html).not.toContain('href="/make"');
  });
});

describe("the desk with an account and a scheduled post", () => {
  const page = text(
    renderToStaticMarkup(
      <>
        <DeskLead connected />
        <DeskSections accounts={[account]} queue={[scheduled]} />
      </>,
    ),
  );

  it("lists the workspace's own account and post", () => {
    expect(page).toContain("01 / online");
    expect(page).toContain("@ada.makes");
    expect(page).toContain("Instagram");
    expect(page).toContain("Opening night");
    expect(page).toContain("Scheduled / Dec 1, 15:30 UTC");
  });

  it("still invents no reach or follower figures", () => {
    expect(page).toContain("No figures yet");
    expect(page).not.toMatch(/followers?\s*\d|\d+(\.\d+)?k\b|\d%/i);
  });

  it("offers making something as the next step", () => {
    expect(renderToStaticMarkup(<DeskLead connected />)).toContain(
      'href="/make"',
    );
  });
});
