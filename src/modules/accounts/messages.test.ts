import { describe, expect, it } from "vitest";
import { CONNECT_ERROR_CODES } from "@/integrations/social/connect/types";
import { noticeFor } from "./messages";

describe("noticeFor", () => {
  it("has nothing to say without a result", () => {
    expect(noticeFor({})).toBeNull();
  });

  it("counts connected accounts", () => {
    expect(noticeFor({ connected: "1" })?.text).toBe("1 account connected.");
    expect(noticeFor({ connected: "3" })).toEqual({
      tone: "ready",
      text: "3 accounts connected.",
    });
  });

  it("has a message for every error code", () => {
    for (const code of CONNECT_ERROR_CODES) {
      const notice = noticeFor({ error: code });
      expect(notice?.tone).toBe("review");
      expect(notice?.text.length).toBeGreaterThan(20);
    }
  });

  it("never echoes a value it does not recognise", () => {
    const hostile = "<script>alert(1)</script>";
    expect(noticeFor({ error: hostile })?.text).not.toContain("script");
    expect(noticeFor({ error: hostile })?.text).toBe(
      noticeFor({ error: "failed" })?.text,
    );
    expect(noticeFor({ connected: hostile })).toBeNull();
    expect(noticeFor({ connected: "0" })).toBeNull();
    expect(noticeFor({ connected: "-1" })).toBeNull();
  });

  it("confirms a disconnect", () => {
    expect(noticeFor({ disconnected: "1" })?.tone).toBe("ready");
  });
});
