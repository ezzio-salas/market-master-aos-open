import { describe, expect, it } from "vitest";
import {
  can,
  PERMISSIONS,
  ROLES,
  type Permission,
  type Role,
} from "./permissions";

const EXPECTED: Record<Permission, Record<Role, boolean>> = {
  "workspace:read": { owner: true, admin: true, editor: true, viewer: true },
  "content:write": { owner: true, admin: true, editor: true, viewer: false },
  "accounts:manage": { owner: true, admin: true, editor: false, viewer: false },
  "agent:manage": { owner: true, admin: true, editor: false, viewer: false },
  "members:manage": { owner: true, admin: true, editor: false, viewer: false },
  "workspace:manage": {
    owner: true,
    admin: false,
    editor: false,
    viewer: false,
  },
};

describe("can", () => {
  const cases = PERMISSIONS.flatMap((permission) =>
    ROLES.map(
      (role) => [role, permission, EXPECTED[permission][role]] as const,
    ),
  );

  it.each(cases)("%s / %s is %s", (role, permission, allowed) => {
    expect(can(role, permission)).toBe(allowed);
  });

  it("covers every role and permission", () => {
    expect(cases).toHaveLength(ROLES.length * PERMISSIONS.length);
  });

  it("refuses a role or permission it does not know", () => {
    expect(can("superuser" as Role, "workspace:read")).toBe(false);
    expect(can("owner", "billing:manage" as Permission)).toBe(false);
  });
});
