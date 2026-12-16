import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The sample campaign belongs to the public demo. This walks the imports of
 * every signed-in entry point and fails if any chain of them reaches the
 * sample module, so a signed-in screen cannot show invented data by accident.
 */

const SRC = resolve("src");
const SAMPLE = join(SRC, "modules/sample/data.ts");

const IMPORT = /(?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)["']([^"']+)["']/g;

function resolveImport(from: string, specifier: string): string | null {
  const base = specifier.startsWith("@/")
    ? join(SRC, specifier.slice(2))
    : specifier.startsWith(".")
      ? resolve(dirname(from), specifier)
      : null;
  if (!base) return null; // a package
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    join(base, "index.ts"),
    join(base, "index.tsx"),
  ];
  return (
    candidates.find(
      (file) =>
        /\.tsx?$/.test(file) && existsSync(file) && statSync(file).isFile(),
    ) ?? null
  );
}

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)
      ? [path]
      : [];
  });
}

/** The import chain from an entry point to `target`, or null. */
function chainTo(entries: string[], target: string): string[] | null {
  const cameFrom = new Map<string, string | null>();
  const pending = [...entries];
  for (const entry of entries) cameFrom.set(entry, null);

  while (pending.length > 0) {
    const file = pending.pop()!;
    if (file === target) {
      const chain: string[] = [];
      for (let at: string | null = file; at; at = cameFrom.get(at) ?? null) {
        chain.unshift(relative(SRC, at));
      }
      return chain;
    }
    for (const match of readFileSync(file, "utf8").matchAll(IMPORT)) {
      const next = resolveImport(file, match[1]);
      if (next && !cameFrom.has(next)) {
        cameFrom.set(next, file);
        pending.push(next);
      }
    }
  }
  return null;
}

const DEMO = join(SRC, "app/demo");
const appFiles = sourceFiles(join(SRC, "app"));
const signedIn = [
  ...appFiles.filter((file) => !file.startsWith(DEMO)),
  join(SRC, "proxy.ts"),
];
const demo = appFiles.filter((file) => file.startsWith(DEMO));

describe("sample data", () => {
  it("is reachable from the demo (so this test can see imports)", () => {
    expect(chainTo(demo, SAMPLE)).not.toBeNull();
  });

  it("is not reachable from any signed-in route", () => {
    expect(chainTo(signedIn, SAMPLE)).toBeNull();
  });
});
