import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const shares = sqliteTable("shares", {
  id: text("id").primaryKey(),
  ownerTokenHash: text("owner_token_hash").notNull(),
  storyTitle: text("story_title").notNull(),
  storyContext: text("story_context").notNull(),
  actionDo: text("action_do").notNull(),
  actionDont: text("action_dont").notNull(),
  sourceName: text("source_name").notNull(),
  sourceUrl: text("source_url").notNull(),
  distributorName: text("distributor_name").notNull().default(""),
  arn: text("arn").notNull().default(""),
  euin: text("euin").notNull().default(""),
  phone: text("phone").notNull().default(""),
  disclaimer: text("disclaimer").notNull(),
  brandColor: text("brand_color").notNull().default("#d0aa65"),
  imageKey: text("image_key").notNull(),
  createdAt: integer("created_at").notNull(),
  expiresAt: integer("expires_at").notNull(),
  revokedAt: integer("revoked_at"),
  views: integer("views").notNull().default(0),
  sourceClicks: integer("source_clicks").notNull().default(0),
  contactClicks: integer("contact_clicks").notNull().default(0),
});

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  googleSub: text("google_sub").notNull().unique(),
  email: text("email").notNull(),
  name: text("name").notNull().default(""),
  title: text("title").notNull().default(""),
  photo: text("photo").notNull().default(""),
  interests: text("interests").notNull().default("[]"),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
  lastSeenAt: integer("last_seen_at").notNull(),
  deletedAt: integer("deleted_at"),
}, (table) => [
  index("users_email_idx").on(table.email),
  index("users_last_seen_idx").on(table.lastSeenAt),
]);

export const userSaves = sqliteTable("user_saves", {
  userId: text("user_id").notNull(),
  storyId: text("story_id").notNull(),
  storyJson: text("story_json").notNull(),
  createdAt: integer("created_at").notNull(),
}, (table) => [
  primaryKey({ columns: [table.userId, table.storyId] }),
]);

export const userEvents = sqliteTable("user_events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id"),
  anonymousId: text("anonymous_id"),
  sessionId: text("session_id"),
  eventName: text("event_name").notNull(),
  storyId: text("story_id"),
  topic: text("topic"),
  properties: text("properties").notNull().default("{}"),
  occurredAt: integer("occurred_at").notNull(),
}, (table) => [
  index("events_time_idx").on(table.occurredAt),
  index("events_user_idx").on(table.userId, table.occurredAt),
  index("events_name_idx").on(table.eventName, table.occurredAt),
]);

export const clientErrors = sqliteTable("client_errors", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id"),
  anonymousId: text("anonymous_id"),
  sessionId: text("session_id"),
  source: text("source").notNull(),
  severity: text("severity").notNull().default("error"),
  message: text("message").notNull(),
  stack: text("stack").notNull().default(""),
  route: text("route").notNull().default(""),
  release: text("release").notNull().default(""),
  platform: text("platform").notNull().default("web"),
  userAgent: text("user_agent").notNull().default(""),
  context: text("context").notNull().default("{}"),
  fingerprint: text("fingerprint").notNull().default(""),
  occurredAt: integer("occurred_at").notNull(),
}, (table) => [
  index("client_errors_time_idx").on(table.occurredAt),
  index("client_errors_fingerprint_idx").on(table.fingerprint, table.occurredAt),
  index("client_errors_source_idx").on(table.source, table.occurredAt),
]);

export const pushSubscriptions = sqliteTable("push_subscriptions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  endpoint: text("endpoint").notNull().unique(),
  userId: text("user_id"),
  anonymousId: text("anonymous_id"),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  platform: text("platform").notNull().default("web"),
  tzOffsetMinutes: integer("tz_offset_minutes").notNull().default(330),
  daily: integer("daily").notNull().default(1),
  topics: integer("topics").notNull().default(1),
  breaking: integer("breaking").notNull().default(1),
  streak: integer("streak").notNull().default(0),
  dailyTime: text("daily_time").notNull().default("07:30"),
  quietStart: text("quiet_start").notNull().default("22:00"),
  quietEnd: text("quiet_end").notNull().default("07:00"),
  lastDailyDate: text("last_daily_date").notNull().default(""),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
}, (table) => [
  index("push_subs_user_idx").on(table.userId),
  index("push_subs_daily_idx").on(table.daily, table.updatedAt),
]);
