/**
 * What each role may do in a workspace. This is the only place that decides:
 * screens read it to hide a control, and the server reads it again to refuse,
 * whatever the screen showed.
 */

/** Most to least privileged. The order is the `member_role` enum's order. */
export const ROLES = ["owner", "admin", "editor", "viewer"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  /** See the workspace's screens and data. */
  "workspace:read",
  /** Drafts, posts, media, generation and scheduling. */
  "content:write",
  /** Connect and disconnect social accounts. */
  "accounts:manage",
  /** Change what the agents know about the workspace. */
  "agent:manage",
  /** Invite people, change a role, remove a member. */
  "members:manage",
  /** Rename the workspace. */
  "workspace:manage",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const GRANTS: Record<Role, readonly Permission[]> = {
  owner: PERMISSIONS,
  admin: [
    "workspace:read",
    "content:write",
    "accounts:manage",
    "agent:manage",
    "members:manage",
  ],
  editor: ["workspace:read", "content:write"],
  viewer: ["workspace:read"],
};

/** False for anything not granted, including a role this file does not know. */
export function can(role: Role, permission: Permission): boolean {
  return GRANTS[role]?.includes(permission) ?? false;
}
