import { beforeEach, describe, expect, it, vi } from "vitest";

const publishDuePosts = vi.hoisted(() => vi.fn());
vi.mock("@/modules/publishing/publish-due", () => ({ publishDuePosts }));

import { GET } from "./route";

const call = (authorization?: string) =>
  GET(
    new Request("https://app.test/api/cron/publish", {
      headers: authorization ? { authorization } : {},
    }),
  );

beforeEach(() => {
  publishDuePosts.mockReset();
  publishDuePosts.mockResolvedValue({ published: 0, failed: 0 });
});

describe("cron publish route", () => {
  it.each([undefined, "Bearer wrong", "Bearer undefined", "test-cron-secret"])(
    "refuses %j",
    async (authorization) => {
      expect((await call(authorization)).status).toBe(401);
      expect(publishDuePosts).not.toHaveBeenCalled();
    },
  );

  it("runs for the cron secret", async () => {
    const response = await call("Bearer test-cron-secret");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ published: 0, failed: 0 });
  });
});
