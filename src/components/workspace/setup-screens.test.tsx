import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { AccountSummary } from "@/modules/accounts/service";
import { MakeSetup } from "./make-setup";
import { ReleaseSetup } from "./release-setup";

const text = (html: string) =>
  html
    .replace(/<!--.*?-->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");

const account: AccountSummary = {
  id: "a1",
  network: "facebook",
  handle: "Ada Makes",
  connectedAt: new Date("2026-11-29T10:00:00Z"),
};

describe("Make before generation is connected", () => {
  const html = renderToStaticMarkup(
    <MakeSetup
      providers={[
        { id: "openai", name: "OpenAI", supports: ["image"] },
        {
          id: "google",
          name: "Google Gemini / Veo",
          supports: ["image", "video"],
        },
      ]}
    />,
  );
  const page = text(html);

  it("says generation is not connected and names the providers", () => {
    expect(page).toContain("Not connected");
    expect(page).toContain("OpenAI");
    expect(page).toContain("Google Gemini / Veo");
    expect(page).toContain("image & video");
  });

  it("shows none of the sample campaign, only a link to the demo", () => {
    expect(page).not.toMatch(/Forma|making room|Less noise/i);
    expect(html).toContain('href="/demo/make"');
  });
});

describe("Release before there is anything to release", () => {
  it("asks for an account when none is connected", () => {
    const html = renderToStaticMarkup(<ReleaseSetup accounts={[]} />);
    expect(text(html)).toContain("Nothing connected");
    expect(text(html)).toContain("Connect an account");
    expect(html).toContain('href="/accounts"');
  });

  it("lists the workspace's own accounts as destinations", () => {
    const page = text(
      renderToStaticMarkup(<ReleaseSetup accounts={[account]} />),
    );
    expect(page).toContain("01 / connected");
    expect(page).toContain("Ada Makes");
    expect(page).toContain("Facebook");
    expect(page).not.toMatch(/forma/i);
  });

  it("says nothing is waiting to be released", () => {
    expect(
      text(renderToStaticMarkup(<ReleaseSetup accounts={[account]} />)),
    ).toContain("Nothing to release");
  });
});
