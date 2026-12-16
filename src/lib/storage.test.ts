import { beforeEach, describe, expect, it, vi } from "vitest";

const put = vi.hoisted(() => vi.fn());
vi.mock("@vercel/blob", () => ({ put }));

import { storeMedia } from "./storage";

beforeEach(() => {
  put.mockReset();
  put.mockResolvedValue({ url: "https://blob.test/cat-abc123.png" });
});

describe("storeMedia", () => {
  it("stores an image and returns its URL", async () => {
    const url = await storeMedia("cat.png", new Blob(["x"]), "image/png");

    expect(url).toBe("https://blob.test/cat-abc123.png");
    expect(put).toHaveBeenCalledWith(
      "cat.png",
      expect.anything(),
      expect.objectContaining({ contentType: "image/png" }),
    );
  });

  it.each(["text/html", "image/svg+xml", "application/javascript", ""])(
    "refuses %j, which a browser could run",
    async (contentType) => {
      await expect(
        storeMedia("x", new Blob(["x"]), contentType),
      ).rejects.toThrow(/Unsupported media type/);
      expect(put).not.toHaveBeenCalled();
    },
  );
});
