import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { NETWORK_IDS } from "@/config/networks";
import { ROLES } from "@/modules/identity/permissions";

/**
 * Every person has their own workspace, and everything they make or connect
 * belongs to a workspace. People reach a workspace through a membership,
 * which carries their role in it.
 */

const id = () => uuid().primaryKey().defaultRandom();
const createdAt = () =>
  timestamp({ withTimezone: true }).notNull().defaultNow();
const workspaceId = () =>
  uuid()
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" });

export const networkEnum = pgEnum("network", NETWORK_IDS);
export const mediaKindEnum = pgEnum("media_kind", ["image", "video"]);
export const mediaSourceEnum = pgEnum("media_source", ["upload", "generated"]);
export const jobStatusEnum = pgEnum("job_status", [
  "queued",
  "running",
  "succeeded",
  "failed",
]);
export const postStatusEnum = pgEnum("post_status", [
  "draft",
  "scheduled",
  "published",
  "failed",
]);
export const memberRoleEnum = pgEnum("member_role", ROLES);

export const workspaces = pgTable("workspaces", {
  id: id(),
  name: text().notNull(),
  createdAt: createdAt(),
});

/**
 * One row per person. Identity is the Auth0 subject: an email can change, and
 * is only trusted for matching once Auth0 says it is verified.
 */
export const users = pgTable("users", {
  id: id(),
  auth0Sub: text().notNull().unique(),
  email: text().notNull(),
  emailVerified: boolean().notNull().default(false),
  name: text(),
  /** The workspace the person last chose. Ignored once they leave it. */
  activeWorkspaceId: uuid().references((): AnyPgColumn => workspaces.id, {
    onDelete: "set null",
  }),
  /** When the person finished or skipped the welcome tour. Null until then. */
  welcomedAt: timestamp({ withTimezone: true }),
  createdAt: createdAt(),
});

/** A person's place in a workspace. Their role is read here on every request. */
export const workspaceMembers = pgTable(
  "workspace_members",
  {
    id: id(),
    workspaceId: workspaceId(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: memberRoleEnum().notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex("workspace_members_identity").on(
      table.workspaceId,
      table.userId,
    ),
    index("workspace_members_user").on(table.userId),
    // Exactly one owner: a second insert or promotion fails in the database.
    uniqueIndex("workspace_members_one_owner")
      .on(table.workspaceId)
      .where(sql`${table.role} = 'owner'`),
  ],
);

/**
 * An offer of a role to an email address. It becomes a membership only when a
 * signed-in person with that verified address accepts it.
 */
export const workspaceInvites = pgTable(
  "workspace_invites",
  {
    id: id(),
    workspaceId: workspaceId(),
    /** Lower-cased. */
    email: text().notNull(),
    role: memberRoleEnum().notNull(),
    invitedBy: uuid().references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex("workspace_invites_identity").on(
      table.workspaceId,
      table.email,
    ),
    index("workspace_invites_email").on(table.email),
  ],
);

/** What the agents know about a workspace: its brand, voice and standing notes. */
export const agentContext = pgTable("agent_context", {
  id: id(),
  workspaceId: workspaceId().unique(),
  brandName: text(),
  voice: text(),
  instructions: text(),
  settings: jsonb().$type<Record<string, unknown>>().notNull().default({}),
  updatedBy: uuid().references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/** A connected account on one network. Tokens are stored encrypted. */
export const socialAccounts = pgTable(
  "social_accounts",
  {
    id: id(),
    workspaceId: workspaceId(),
    network: networkEnum().notNull(),
    externalId: text().notNull(),
    handle: text().notNull(),
    accessTokenEncrypted: text().notNull(),
    refreshTokenEncrypted: text(),
    tokenExpiresAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex("social_accounts_identity").on(
      table.workspaceId,
      table.network,
      table.externalId,
    ),
  ],
);

/** An image or video in the library, stored in Vercel Blob. */
export const mediaAssets = pgTable("media_assets", {
  id: id(),
  workspaceId: workspaceId(),
  kind: mediaKindEnum().notNull(),
  source: mediaSourceEnum().notNull(),
  url: text().notNull(),
  mimeType: text().notNull(),
  sizeBytes: integer(),
  width: integer(),
  height: integer(),
  durationSeconds: integer(),
  createdAt: createdAt(),
});

/** One request to an AI provider. Video jobs are slow, so they are polled. */
export const generationJobs = pgTable("generation_jobs", {
  id: id(),
  workspaceId: workspaceId(),
  provider: text().notNull(),
  kind: mediaKindEnum().notNull(),
  prompt: text().notNull(),
  options: jsonb().$type<Record<string, unknown>>(),
  status: jobStatusEnum().notNull().default("queued"),
  /** The provider's own id for the job, used to poll for the result. */
  externalJobId: text(),
  resultAssetId: uuid().references(() => mediaAssets.id, {
    onDelete: "set null",
  }),
  error: text(),
  createdAt: createdAt(),
});

/** The content of a post, independent of where it goes. */
export const posts = pgTable("posts", {
  id: id(),
  workspaceId: workspaceId(),
  caption: text().notNull().default(""),
  mediaAssetIds: uuid().array().notNull().default([]),
  createdAt: createdAt(),
});

/** One post going to one account. Status lives here, per destination. */
export const postTargets = pgTable("post_targets", {
  id: id(),
  workspaceId: workspaceId(),
  postId: uuid()
    .notNull()
    .references(() => posts.id, { onDelete: "cascade" }),
  socialAccountId: uuid()
    .notNull()
    .references(() => socialAccounts.id, { onDelete: "cascade" }),
  /** Overrides the post caption for this network when set. */
  captionOverride: text(),
  status: postStatusEnum().notNull().default("draft"),
  scheduledAt: timestamp({ withTimezone: true }),
  publishedAt: timestamp({ withTimezone: true }),
  externalPostId: text(),
  externalUrl: text(),
  error: text(),
  createdAt: createdAt(),
});
