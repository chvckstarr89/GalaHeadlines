import { sql } from "drizzle-orm";
import { pgTable, text, varchar, boolean, integer, timestamp, numeric, index, jsonb, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Users table compatible with Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").unique(),
  password: text("password"), // Optional - null for OAuth users (Replit Auth)
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  isAdmin: boolean("is_admin").default(false), // For admin access control - kept for backward compatibility
  role: text("role").$type<"admin" | "editor" | "viewer" | "pending" | "suspended">().default("pending"),
  status: text("status").$type<"active" | "suspended" | "invited">().default("active"),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// User invitations table
export const invites = pgTable("invites", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  role: text("role").$type<"admin" | "editor" | "viewer">().notNull(),
  inviterId: varchar("inviter_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  token: varchar("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  acceptedAt: timestamp("accepted_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  emailIdx: index("invites_email_idx").on(table.email),
  tokenIdx: index("invites_token_idx").on(table.token),
  expiresAtIdx: index("invites_expires_at_idx").on(table.expiresAt),
}));

// Audit log table for tracking user management actions
export const auditLogs = pgTable("audit_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  actorId: varchar("actor_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(), // "user_role_changed", "user_suspended", "invite_sent", etc.
  entityType: text("entity_type").notNull(), // "user", "invite", etc.
  entityId: varchar("entity_id").notNull(),
  metadata: jsonb("metadata"), // Additional context like old/new values
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  createdAtIdx: index("audit_logs_created_at_idx").on(table.createdAt),
  entityTypeIdx: index("audit_logs_entity_type_idx").on(table.entityType),
  actorIdIdx: index("audit_logs_actor_id_idx").on(table.actorId),
}));

// Media assets table - stores all images and videos
export const mediaAssets = pgTable("media_assets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull().$type<"image" | "video">(),
  url: text("url").notNull(),
  thumbnail: text("thumbnail"), // For videos
  alt: text("alt").notNull(),
  caption: text("caption"),
  aspectRatio: text("aspect_ratio").$type<"square" | "landscape" | "portrait" | "wide">(),
  fileSize: integer("file_size"), // in bytes
  duration: integer("duration"), // for videos, in seconds
  photographer: text("photographer"), // who took it
  location: text("location"), // where it was taken
  visible: boolean("visible").notNull().default(true),
  orderIndex: integer("order_index").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  typeIdx: index("media_assets_type_idx").on(table.type),
  visibleIdx: index("media_assets_visible_idx").on(table.visible),
}));

// Headlines table - main content items (photography, videography, sales, etc.)
export const headlines = pgTable("headlines", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  content: text("content").notNull(),
  department: text("department").notNull().$type<"photography" | "videography" | "wow-factors" | "sales" | "marketing" | "operations" | "hr" | "finance" | "company">(),
  featured: boolean("featured").default(false),
  cardSize: text("card_size").$type<"small" | "medium" | "large" | "extra-large">().default("medium"),
  cardType: text("card_type").$type<"regular" | "gallery-of-the-week" | "video-of-the-week" | "cover-photo">().default("regular"),
  likes: integer("likes").default(0),
  commentCount: integer("comment_count").default(0),
  views: integer("views").default(0).notNull(),
  ctaText: text("cta_text"),
  ctaUrl: text("cta_url"),
  visible: boolean("visible").notNull().default(true),
  orderIndex: integer("order_index").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  departmentIdx: index("headlines_department_idx").on(table.department),
  featuredIdx: index("headlines_featured_idx").on(table.featured),
  visibleIdx: index("headlines_visible_idx").on(table.visible),
  createdAtIdx: index("headlines_created_at_idx").on(table.createdAt),
  cardTypeIdx: index("headlines_card_type_idx").on(table.cardType),
}));

// Join table for headlines to media relationship (many-to-many)
export const headlineMedia = pgTable("headline_media", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  headlineId: varchar("headline_id").notNull().references(() => headlines.id, { onDelete: "cascade" }),
  mediaId: varchar("media_id").notNull().references(() => mediaAssets.id, { onDelete: "cascade" }),
  orderIndex: integer("order_index").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  headlineIdIdx: index("headline_media_headline_id_idx").on(table.headlineId),
  mediaIdIdx: index("headline_media_media_id_idx").on(table.mediaId),
}));

// Gallery collections table - for curated photo galleries
export const galleryCollections = pgTable("gallery_collections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  photographer: text("photographer"),
  location: text("location"),
  eventType: text("event_type"), // Wedding, Engagement, etc.
  featured: boolean("featured").default(false),
  visible: boolean("visible").notNull().default(true),
  orderIndex: integer("order_index").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  featuredIdx: index("gallery_collections_featured_idx").on(table.featured),
  visibleIdx: index("gallery_collections_visible_idx").on(table.visible),
  eventTypeIdx: index("gallery_collections_event_type_idx").on(table.eventType),
}));

// Join table for gallery collections to media relationship (many-to-many)
export const galleryCollectionMedia = pgTable("gallery_collection_media", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  galleryId: varchar("gallery_id").notNull().references(() => galleryCollections.id, { onDelete: "cascade" }),
  mediaId: varchar("media_id").notNull().references(() => mediaAssets.id, { onDelete: "cascade" }),
  orderIndex: integer("order_index").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  galleryIdIdx: index("gallery_collection_media_gallery_id_idx").on(table.galleryId),
  mediaIdIdx: index("gallery_collection_media_media_id_idx").on(table.mediaId),
}));

// Sales metrics table - for performance data
export const salesMetrics = pgTable("sales_metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  value: numeric("value", { precision: 12, scale: 2 }).notNull(),
  target: numeric("target", { precision: 12, scale: 2 }),
  format: text("format").notNull().$type<"currency" | "number" | "percentage">(),
  trend: text("trend").notNull().$type<"up" | "down" | "neutral">(),
  trendValue: numeric("trend_value", { precision: 8, scale: 2 }).notNull(),
  description: text("description"),
  category: text("category").notNull().$type<"revenue" | "bookings" | "leads" | "performance">(),
  period: text("period").default("month"), // week, month, quarter, year
  visible: boolean("visible").notNull().default(true),
  orderIndex: integer("order_index").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  categoryIdx: index("sales_metrics_category_idx").on(table.category),
  periodIdx: index("sales_metrics_period_idx").on(table.period),
  visibleIdx: index("sales_metrics_visible_idx").on(table.visible),
  createdAtIdx: index("sales_metrics_created_at_idx").on(table.createdAt),
}));

// Reviews table - client testimonials
export const reviews = pgTable("reviews", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  rating: integer("rating").notNull(),
  content: text("content").notNull(),
  clientName: text("client_name").notNull(),
  artistName: text("artist_name"),
  artistDivision: text("artist_division"), // Photography, Videography, etc.
  artistMarket: text("artist_market"), // Minnesota, Wisconsin, etc.
  eventType: text("event_type").default("Wedding"), // All reviews are weddings
  eventDate: timestamp("event_date"),
  featured: boolean("featured").default(false),
  visible: boolean("visible").notNull().default(true),
  orderIndex: integer("order_index").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  ratingIdx: index("reviews_rating_idx").on(table.rating),
  artistDivisionIdx: index("reviews_artist_division_idx").on(table.artistDivision),
  eventTypeIdx: index("reviews_event_type_idx").on(table.eventType),
  featuredIdx: index("reviews_featured_idx").on(table.featured),
  visibleIdx: index("reviews_visible_idx").on(table.visible),
  createdAtIdx: index("reviews_created_at_idx").on(table.createdAt),
}));

// User likes table - track which headlines users have liked
export const userLikes = pgTable("user_likes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  headlineId: varchar("headline_id").notNull().references(() => headlines.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index("user_likes_user_id_idx").on(table.userId),
  headlineIdIdx: index("user_likes_headline_id_idx").on(table.headlineId),
}));

// Headline comments table - user comments on headlines
export const headlineComments = pgTable("headline_comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  headlineId: varchar("headline_id").notNull().references(() => headlines.id, { onDelete: "cascade" }),
  userId: varchar("user_id").references(() => users.id, { onDelete: "set null" }), // nullable for anonymous comments
  userName: text("user_name").notNull(), // stored name for display
  content: text("content").notNull(),
  visible: boolean("visible").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  headlineIdIdx: index("headline_comments_headline_id_idx").on(table.headlineId),
  createdAtIdx: index("headline_comments_created_at_idx").on(table.createdAt),
  visibleIdx: index("headline_comments_visible_idx").on(table.visible),
}));

// Insert schemas using drizzle-zod
export const insertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true,
});

export const upsertUserSchema = createInsertSchema(users).pick({
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  profileImageUrl: true,
});

export const insertMediaAssetSchema = createInsertSchema(mediaAssets).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertHeadlineSchema = createInsertSchema(headlines).omit({
  id: true,
  likes: true,
  commentCount: true,
  views: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  mediaIds: z.array(z.string()).optional(),
});

export const insertHeadlineMediaSchema = createInsertSchema(headlineMedia).omit({
  id: true,
  createdAt: true,
});

export const insertGalleryCollectionSchema = createInsertSchema(galleryCollections).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertGalleryCollectionMediaSchema = createInsertSchema(galleryCollectionMedia).omit({
  id: true,
  createdAt: true,
});

export const insertSalesMetricSchema = createInsertSchema(salesMetrics).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertReviewSchema = createInsertSchema(reviews).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  eventType: z.string().optional().default("Wedding"),
  eventDate: z.union([
    z.string().optional(),
    z.date().optional(),
    z.null()
  ]).optional().transform((val) => {
    if (!val || val === "" || val === null) {
      return null;
    }
    if (typeof val === "string") {
      const date = new Date(val);
      return isNaN(date.getTime()) ? null : date;
    }
    return val;
  }),
});

export const insertUserLikeSchema = createInsertSchema(userLikes).omit({
  id: true,
  createdAt: true,
});

export const insertHeadlineCommentSchema = createInsertSchema(headlineComments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Insert types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpsertUser = z.infer<typeof upsertUserSchema>;
export type InsertMediaAsset = z.infer<typeof insertMediaAssetSchema>;
export type InsertHeadline = z.infer<typeof insertHeadlineSchema>;
export type InsertHeadlineMedia = z.infer<typeof insertHeadlineMediaSchema>;
export type InsertGalleryCollection = z.infer<typeof insertGalleryCollectionSchema>;
export type InsertGalleryCollectionMedia = z.infer<typeof insertGalleryCollectionMediaSchema>;
export type InsertSalesMetric = z.infer<typeof insertSalesMetricSchema>;
export type InsertReview = z.infer<typeof insertReviewSchema>;
export type InsertUserLike = z.infer<typeof insertUserLikeSchema>;
export type InsertHeadlineComment = z.infer<typeof insertHeadlineCommentSchema>;
export type InsertSalesSection = z.infer<typeof insertSalesSectionSchema>;
export type InsertInvite = z.infer<typeof insertInviteSchema>;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type InsertWeeklyPeriod = z.infer<typeof insertWeeklyPeriodSchema>;
export type InsertContentSlot = z.infer<typeof insertContentSlotSchema>;
export type InsertWeeklySubmission = z.infer<typeof insertWeeklySubmissionSchema>;
export type RoleUpdate = z.infer<typeof roleUpdateSchema>;
export type StatusUpdate = z.infer<typeof statusUpdateSchema>;
export type UserQuery = z.infer<typeof userQuerySchema>;
export type InviteCreate = z.infer<typeof inviteCreateSchema>;
export type InviteAccept = z.infer<typeof inviteAcceptSchema>;
export type AuditQuery = z.infer<typeof auditQuerySchema>;

// Select types
export type User = typeof users.$inferSelect;
export type MediaAsset = typeof mediaAssets.$inferSelect;
export type Headline = typeof headlines.$inferSelect;
export type HeadlineMedia = typeof headlineMedia.$inferSelect;
export type GalleryCollection = typeof galleryCollections.$inferSelect;
export type GalleryCollectionMedia = typeof galleryCollectionMedia.$inferSelect;
export type SalesMetric = typeof salesMetrics.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type UserLike = typeof userLikes.$inferSelect;
export type HeadlineComment = typeof headlineComments.$inferSelect;
export type SalesSection = typeof salesSections.$inferSelect;
export type Invite = typeof invites.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
export type WeeklyPeriod = typeof weeklyPeriods.$inferSelect;
export type ContentSlot = typeof contentSlots.$inferSelect;
export type WeeklySubmission = typeof weeklySubmissions.$inferSelect;

// Extended types for frontend use (with related data)
export type HeadlineWithMedia = Headline & {
  media: MediaAsset[];
  isLiked?: boolean;
};

export type GalleryWithMedia = GalleryCollection & {
  media: MediaAsset[];
};

export type MediaWithHeadlines = MediaAsset & {
  headlines?: Headline[];
  galleries?: GalleryCollection[];
};

// Upload-related validation schemas
export const uploadSignRequestSchema = z.object({
  filename: z.string().min(1, "Filename is required"),
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'image/gif'], {
    errorMap: () => ({ message: "Invalid content type. Only JPEG, PNG, WebP, and GIF images are allowed." })
  }),
  isPublic: z.boolean().optional().default(true),
});
export type UploadSignRequest = z.infer<typeof uploadSignRequestSchema>;

export const uploadCompleteRequestSchema = z.object({
  filename: z.string().min(1, "Filename is required"),
  publicUrl: z.string().min(1, "Valid public URL is required").refine(
    (url) => url.startsWith('http') || url.startsWith('/'),
    "Public URL must be a valid URL or relative path starting with /"
  ),
  contentType: z.string().min(1, "Content type is required"),
  fileSize: z.number().int().positive().optional(),
  alt: z.string().min(1, "Alt text is required"),
  caption: z.string().optional(),
  aspectRatio: z.enum(['square', 'landscape', 'portrait', 'wide']).optional().default('landscape'),
  photographer: z.string().optional(),
  location: z.string().optional(),
});
export type UploadCompleteRequest = z.infer<typeof uploadCompleteRequestSchema>;

export const vimeoUploadRequestSchema = z.object({
  vimeoUrl: z.string().url("Valid Vimeo URL is required").refine((url) => {
    const vimeoRegex = /(?:vimeo\.com\/(?:.*#|.*(videos|video)\/)?([0-9]+))(?:\?(.*))?/;
    return vimeoRegex.test(url);
  }, "Invalid Vimeo URL format"),
  alt: z.string().optional(),
  caption: z.string().optional(),
});
export type VimeoUploadRequest = z.infer<typeof vimeoUploadRequestSchema>;

// Sales sections table - for tracking service and venue performance goals
export const salesSections = pgTable("sales_sections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  label: text("label").notNull(), // "Photography", "Videography", "Edward Anne Estate", etc.
  sectionId: text("section_id").notNull().unique(), // "photo_2025_mn", "venue_edward_2025", etc.
  category: text("category").notNull().$type<"service" | "venue">(),
  year: integer("year").notNull(),
  market: text("market").$type<"mn" | "national">(), // Only for services, null for venues
  goal: integer("goal").notNull().default(0),
  actual: integer("actual").notNull().default(0),
  colorToken: text("color_token").notNull().$type<"primary" | "teal" | "charcoal" | "gray">().default("primary"),
  visible: boolean("visible").notNull().default(true),
  computed: boolean("computed").notNull().default(false), // For calculated fields
  iconKey: text("icon_key").default("auto"), // "photography", "video", "building", etc. or "auto" or "custom"
  customIconUrl: text("custom_icon_url"), // For custom uploaded icons
  backgroundImageUrl: text("background_image_url"), // Legacy background image
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  categoryIdx: index("sales_sections_category_idx").on(table.category),
  yearIdx: index("sales_sections_year_idx").on(table.year),
  marketIdx: index("sales_sections_market_idx").on(table.market),
  visibleIdx: index("sales_sections_visible_idx").on(table.visible),
  createdAtIdx: index("sales_sections_created_at_idx").on(table.createdAt),
}));

export const insertSalesSectionSchema = createInsertSchema(salesSections).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// User management Zod schemas
export const insertInviteSchema = createInsertSchema(invites).omit({
  id: true,
  createdAt: true,
});

export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({
  id: true,
  createdAt: true,
});

// User management validation schemas
export const roleUpdateSchema = z.object({
  role: z.enum(["admin", "editor", "viewer", "pending", "suspended"]),
});

export const statusUpdateSchema = z.object({
  status: z.enum(["active", "suspended", "invited"]),
});

export const userQuerySchema = z.object({
  q: z.string().optional(), // Search query
  role: z.enum(["admin", "editor", "viewer", "pending", "suspended"]).optional(),
  status: z.enum(["active", "suspended", "invited"]).optional(),
  limit: z.coerce.number().int().positive().max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const inviteCreateSchema = z.object({
  email: z.string().email("Valid email address is required"),
  role: z.enum(["admin", "editor", "viewer"]),
});

export const inviteAcceptSchema = z.object({
  token: z.string().min(1, "Token is required"),
});

export const auditQuerySchema = z.object({
  entityType: z.string().optional(),
  entityId: z.string().optional(),
  actorId: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

// Weekly Content System Tables

// Weekly periods table - tracks each publication week
export const weeklyPeriods = pgTable("weekly_periods", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  year: integer("year").notNull(),
  weekNumber: integer("week_number").notNull(), // ISO week number (1-53)
  startDate: timestamp("start_date").notNull(), // Monday of the week
  endDate: timestamp("end_date").notNull(), // Sunday of the week
  status: text("status").$type<"draft" | "active" | "published" | "archived">().default("draft"),
  title: text("title"), // "Week of January 15, 2024" or custom title
  isActive: boolean("is_active").default(false), // Only one active week at a time
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  yearWeekIdx: index("weekly_periods_year_week_idx").on(table.year, table.weekNumber),
  statusIdx: index("weekly_periods_status_idx").on(table.status),
  isActiveIdx: index("weekly_periods_is_active_idx").on(table.isActive),
}));

// Content slots definition - defines what content types are needed each week
export const contentSlots = pgTable("content_slots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull().$type<"quote" | "video" | "gallery">(),
  name: text("name").notNull(), // "Quote of the Week", "Video of the Week", etc.
  description: text("description"), // Instructions for contributors
  requiredRole: text("required_role").$type<"admin" | "editor" | "viewer">(), // Department-specific access
  department: text("department").$type<"photography" | "videography" | "wow-factors" | "sales" | "marketing" | "operations" | "hr" | "company">(), // Department restriction
  isActive: boolean("is_active").default(true),
  displayOrder: integer("display_order").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  typeIdx: index("content_slots_type_idx").on(table.type),
  departmentIdx: index("content_slots_department_idx").on(table.department),
  isActiveIdx: index("content_slots_is_active_idx").on(table.isActive),
}));

// Weekly submissions - user contributions for each slot
export const weeklySubmissions = pgTable("weekly_submissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  weekId: varchar("week_id").notNull().references(() => weeklyPeriods.id, { onDelete: "cascade" }),
  slotId: varchar("slot_id").notNull().references(() => contentSlots.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  
  // Content fields - different types use different fields
  title: text("title"), // For all types
  content: text("content"), // Quote text, video description, gallery description
  author: text("author"), // Quote author
  artistName: text("artist_name"), // Video/Gallery artist
  market: text("market"), // Video/Gallery market
  externalUrl: text("external_url"), // Video link, full gallery link
  mediaIds: text("media_ids").array(), // Gallery photo IDs (JSON array of media asset IDs)
  
  // Workflow fields
  status: text("status").$type<"draft" | "submitted" | "approved" | "rejected" | "published">().default("draft"),
  approvedBy: varchar("approved_by").references(() => users.id, { onDelete: "set null" }),
  approvedAt: timestamp("approved_at"),
  rejectionReason: text("rejection_reason"),
  notes: text("notes"), // Admin notes
  
  // Metadata
  isSelected: boolean("is_selected").default(false), // If multiple submissions, which one is chosen
  submittedAt: timestamp("submitted_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  weekSlotIdx: index("weekly_submissions_week_slot_idx").on(table.weekId, table.slotId),
  statusIdx: index("weekly_submissions_status_idx").on(table.status),
  userIdIdx: index("weekly_submissions_user_id_idx").on(table.userId),
  isSelectedIdx: index("weekly_submissions_is_selected_idx").on(table.isSelected),
  submittedAtIdx: index("weekly_submissions_submitted_at_idx").on(table.submittedAt),
}));

// Weekly content insert schemas (must be after table definitions)
export const insertWeeklyPeriodSchema = createInsertSchema(weeklyPeriods).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertContentSlotSchema = createInsertSchema(contentSlots).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWeeklySubmissionSchema = createInsertSchema(weeklySubmissions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Weekly sales snapshots - tracks deal counts per service/venue per week
export const weeklySalesSnapshots = pgTable("weekly_sales_snapshots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  weekId: varchar("week_id").notNull().references(() => weeklyPeriods.id, { onDelete: "cascade" }),
  salesSectionId: varchar("sales_section_id").notNull().references(() => salesSections.id, { onDelete: "cascade" }),
  dealCount: integer("deal_count").notNull().default(0), // Number of deals closed this week
  
  // Metadata for tracking
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  weekSectionIdx: index("weekly_sales_week_section_idx").on(table.weekId, table.salesSectionId),
  weekIdx: index("weekly_sales_week_idx").on(table.weekId),
  sectionIdx: index("weekly_sales_section_idx").on(table.salesSectionId),
  // Unique constraint to prevent duplicate entries for same week+section
  uniqueWeekSection: unique("unique_week_section").on(table.weekId, table.salesSectionId),
}));

export const insertWeeklySalesSnapshotSchema = createInsertSchema(weeklySalesSnapshots).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertWeeklySalesSnapshot = z.infer<typeof insertWeeklySalesSnapshotSchema>;
export type WeeklySalesSnapshot = typeof weeklySalesSnapshots.$inferSelect;
