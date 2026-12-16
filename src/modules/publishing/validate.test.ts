import { describe, expect, it } from "vitest";
import { validateForNetwork } from "./validate";

const image = { kind: "image" as const };
const video = { kind: "video" as const };

describe("validateForNetwork", () => {
  it("accepts a text-only post on X", () => {
    expect(validateForNetwork({ caption: "hello", media: [] }, "x")).toEqual(
      [],
    );
  });

  it("rejects a caption over the network limit", () => {
    const problems = validateForNetwork(
      { caption: "a".repeat(281), media: [] },
      "x",
    );
    expect(problems).toEqual(["Caption is 281 characters; X allows 280."]);
  });

  it("counts an emoji as one character", () => {
    const caption = "a".repeat(279) + "🚀";
    expect(validateForNetwork({ caption, media: [] }, "x")).toEqual([]);
  });

  it("requires media on Instagram", () => {
    expect(
      validateForNetwork({ caption: "hi", media: [] }, "instagram"),
    ).toEqual(["Instagram needs media to post."]);
  });

  it("rejects an image on YouTube", () => {
    expect(
      validateForNetwork({ caption: "hi", media: [image] }, "youtube"),
    ).toEqual(["YouTube does not accept image posts."]);
  });

  it("accepts a video on YouTube", () => {
    expect(
      validateForNetwork({ caption: "hi", media: [video] }, "youtube"),
    ).toEqual([]);
  });

  it("rejects an empty post", () => {
    expect(validateForNetwork({ caption: "  ", media: [] }, "threads")).toEqual(
      ["The post is empty."],
    );
  });
});
