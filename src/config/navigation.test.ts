import { describe, expect, it } from "vitest";
import {
  DEMO_BASE,
  isActive,
  isPublicPath,
  NAV_ITEMS,
  screenName,
  stripBase,
  withBase,
} from "./navigation";

describe("isActive", () => {
  it("matches the desk only at the root", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/make", "/")).toBe(false);
  });

  it("matches a section and its sub-paths", () => {
    expect(isActive("/make", "/make")).toBe(true);
    expect(isActive("/distribute/x", "/distribute")).toBe(true);
  });

  it("does not match a different section with the same prefix", () => {
    expect(isActive("/makeshift", "/make")).toBe(false);
  });
});

describe("NAV_ITEMS", () => {
  it("lists the five numbered sections in order", () => {
    expect(NAV_ITEMS.map((item) => `${item.index} ${item.label}`)).toEqual([
      "01 Desk",
      "02 Make",
      "03 Distribute",
      "04 Signals",
      "05 Library",
    ]);
  });
});

describe("the public demo", () => {
  it("is open without a session, and nothing beside it is", () => {
    expect(isPublicPath("/demo")).toBe(true);
    expect(isPublicPath("/demo/make")).toBe(true);
    expect(isPublicPath("/login")).toBe(true);
    for (const path of [
      "/",
      "/make",
      "/distribute",
      "/demonstration",
      "/x/demo",
    ]) {
      expect(isPublicPath(path)).toBe(false);
    }
  });

  it("prefixes in-app links with the demo base", () => {
    expect(withBase(DEMO_BASE, "/")).toBe("/demo");
    expect(withBase(DEMO_BASE, "/make?mode=video")).toBe(
      "/demo/make?mode=video",
    );
    expect(withBase("", "/make")).toBe("/make");
  });

  it("reads a demo path as the screen it shows", () => {
    expect(stripBase("/demo")).toBe("/");
    expect(stripBase("/demo/distribute")).toBe("/distribute");
    expect(stripBase("/make")).toBe("/make");
    expect(stripBase("/demonstration")).toBe("/demonstration");
    expect(screenName(stripBase("/demo/make"), "video")).toBe("Motion room");
    expect(screenName(stripBase("/demo"))).toBe("Broadcast desk");
  });
});
