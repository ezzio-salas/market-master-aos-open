import { describe, expect, it } from "vitest";
import { firstName, statusLine } from "./status";

// Local time on purpose: the line is built in the reader's own time zone.
const at = (hour: number) => new Date(2026, 10, 29, hour, 30);

describe("statusLine", () => {
  it("gives today's date and a greeting by name", () => {
    expect(statusLine(at(9), "Ada")).toBe(
      "Sun 29 Nov 2026   /   Good morning, Ada",
    );
  });

  it("greets by the time of day", () => {
    expect(statusLine(at(0), "Ada")).toContain("Good morning, Ada");
    expect(statusLine(at(12), "Ada")).toContain("Good afternoon, Ada");
    expect(statusLine(at(17), "Ada")).toContain("Good afternoon, Ada");
    expect(statusLine(at(18), "Ada")).toContain("Good evening, Ada");
  });

  it("greets without a name when there is none", () => {
    expect(statusLine(at(9), null)).toBe("Sun 29 Nov 2026   /   Good morning");
  });
});

describe("firstName", () => {
  it("is the first word of the name", () => {
    expect(firstName("Ada Lovelace")).toBe("Ada");
    expect(firstName("  Ada  ")).toBe("Ada");
  });

  it("is null when there is no name", () => {
    expect(firstName(null)).toBeNull();
    expect(firstName("  ")).toBeNull();
  });
});
