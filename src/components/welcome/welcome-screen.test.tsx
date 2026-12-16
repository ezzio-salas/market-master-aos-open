import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/(dashboard)/welcome/actions", () => ({
  finishWelcome: async () => {},
  saveWorkspaceName: async () => {},
}));

import type { AccountSummary } from "@/modules/accounts/service";
import { WelcomeScreen, type WelcomeProps } from "./welcome-screen";

const text = (html: string) =>
  html
    .replace(/<!--.*?-->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ");

const account: AccountSummary = {
  id: "a1",
  network: "instagram",
  handle: "@ada.makes",
  connectedAt: new Date("2026-11-29T10:00:00Z"),
};

const base: WelcomeProps = {
  step: "start",
  person: "Ada",
  workspaceName: "Ada Makes",
  canRename: true,
  canConnect: true,
  providers: [
    {
      id: "meta",
      name: "Meta",
      networks: ["facebook", "instagram"],
      configured: true,
    },
  ],
  accounts: [],
  generation: [{ id: "openai", name: "OpenAI", supports: ["image"] }],
  connectNotice: null,
  workspaceError: null,
};

const render = (props: Partial<WelcomeProps>) =>
  renderToStaticMarkup(<WelcomeScreen {...base} {...props} />);

describe("the welcome tour", () => {
  it("greets the person and marks where they are", () => {
    const html = render({});
    expect(text(html)).toContain("Welcome, Ada.");
    expect(html).toMatch(/aria-current="step"[^>]*>[\s\S]*?Welcome/);
    expect(html).toContain('href="/welcome?step=workspace"');
    expect(html).toContain('href="/demo"');
  });

  it("greets without a name when there is none", () => {
    expect(text(render({ person: null }))).toContain("Welcome.");
  });

  it("can be skipped from every step but the last", () => {
    for (const step of [
      "start",
      "workspace",
      "accounts",
      "generation",
    ] as const) {
      expect(text(render({ step }))).toContain("Skip the tour");
    }
    const done = text(render({ step: "done" }));
    expect(done).not.toContain("Skip the tour");
    expect(done).toContain("Go to the desk");
  });
});

describe("the workspace step", () => {
  it("offers the current name to keep or change", () => {
    const html = render({ step: "workspace" });
    expect(html).toContain('value="Ada Makes"');
    expect(html).toContain('maxLength="60"');
    expect(text(html)).toContain("Keep this name");
  });

  it("says why a name was not saved", () => {
    const html = render({ step: "workspace", workspaceError: "Too long." });
    expect(html).toContain('role="alert"');
    expect(html).toContain('aria-invalid="true"');
    expect(text(html)).toContain("Too long.");
  });

  it("shows the name without a form to a role that cannot rename", () => {
    const html = render({ step: "workspace", canRename: false });
    expect(html).not.toContain("<input");
    expect(text(html)).toContain("Only its owner can rename it");
  });
});

describe("the accounts step", () => {
  it("offers each provider that can be connected, returning to the tour", () => {
    const html = render({ step: "accounts" });
    expect(html).toContain('href="/api/oauth/meta/start?from=welcome"');
    expect(text(html)).toContain("Ready to connect");
    expect(text(html)).toContain("Facebook & Instagram");
  });

  it("lists the networks that cannot be connected yet", () => {
    const page = text(render({ step: "accounts" }));
    expect(page).toContain("Not available yet");
    expect(page).toContain("TikTok");
  });

  it("shows what was connected and the result of the connect", () => {
    const page = text(
      render({
        step: "accounts",
        accounts: [account],
        connectNotice: { tone: "ready", text: "1 account connected." },
      }),
    );
    expect(page).toContain("1 account connected.");
    expect(page).toContain("1 connected");
    expect(page).toContain("@ada.makes");
    expect(page).toContain("Connect again");
  });

  it("says who to ask instead of offering a control that would fail", () => {
    const html = render({ step: "accounts", canConnect: false });
    expect(html).not.toContain("/api/oauth/");
    expect(text(html)).toContain("owner or an admin");
  });

  it("offers no connect for a provider this install has not set up", () => {
    const html = render({
      step: "accounts",
      providers: [{ ...base.providers[0], configured: false }],
    });
    expect(html).not.toContain("/api/oauth/");
    expect(text(html)).toContain("Not set up on this install");
  });
});

describe("the generation step", () => {
  it("is honest that there is nothing to set up, and asks for no key", () => {
    const html = render({ step: "generation" });
    expect(text(html)).toContain("OpenAI");
    expect(text(html)).toContain("Not available yet");
    expect(html).not.toContain("<input");
  });
});

describe("the last step", () => {
  it("sums up a workspace with an account", () => {
    const page = text(render({ step: "done", accounts: [account] }));
    expect(page).toContain("You are set.");
    expect(page).toContain("Ada Makes");
    expect(page).toContain("1 connected");
  });

  it("says what is still missing when nothing was connected", () => {
    const page = text(render({ step: "done" }));
    expect(page).toContain("Almost there.");
    expect(page).toContain("None yet");
  });
});
