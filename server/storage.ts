import { and, eq, desc, asc, count, sql, or, ilike, gt, isNull } from "drizzle-orm";
import { db } from "./db";
import {
  type User,
  type InsertUser,
  type UpsertUser,
  type MediaAsset,
  type InsertMediaAsset,
  type Headline,
  type InsertHeadline,
  type HeadlineWithMedia,
  type InsertHeadlineMedia,
  type GalleryCollection,
  type InsertGalleryCollection,
  type GalleryWithMedia,
  type InsertGalleryCollectionMedia,
  type SalesMetric,
  type InsertSalesMetric,
  type SalesSection,
  type InsertSalesSection,
  type Review,
  type InsertReview,
  type InsertUserLike,
  type HeadlineComment,
  type InsertHeadlineComment,
  type Invite,
  type InsertInvite,
  type AuditLog,
  type InsertAuditLog,
  type UserQuery,
  type RoleUpdate,
  type StatusUpdate,
  type InviteCreate,
  type AuditQuery,
  type WeeklyPeriod,
  type InsertWeeklyPeriod,
  type ContentSlot,
  type InsertContentSlot,
  type WeeklySubmission,
  type InsertWeeklySubmission,
  type WeeklySalesSnapshot,
  type InsertWeeklySalesSnapshot,
  users,
  invites,
  auditLogs,
  mediaAssets,
  headlines,
  headlineMedia,
  galleryCollections,
  galleryCollectionMedia,
  salesMetrics,
  salesSections,
  reviews,
  userLikes,
  headlineComments,
  weeklyPeriods,
  contentSlots,
  weeklySubmissions,
  weeklySalesSnapshots,
} from "@shared/schema";

import { randomBytes } from "crypto";

export interface IStorage {
  // User operations (Replit Auth compatible)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  createUser(user: InsertUser): Promise<User>;

  // Media operations
  getMediaAsset(id: string): Promise<MediaAsset | undefined>;
  getMediaAssets(options?: { type?: "image" | "video"; visible?: boolean; limit?: number; offset?: number }): Promise<MediaAsset[]>;
  createMediaAsset(media: InsertMediaAsset): Promise<MediaAsset>;
  updateMediaAsset(id: string, updates: Partial<InsertMediaAsset>): Promise<MediaAsset | undefined>;
  deleteMediaAsset(id: string): Promise<boolean>;

  // Headline operations
  getHeadline(id: string): Promise<HeadlineWithMedia | undefined>;
  getHeadlines(options?: {
    department?: string;
    featured?: boolean;
    visible?: boolean;
    limit?: number;
    offset?: number;
    userId?: string; // for like status
  }): Promise<HeadlineWithMedia[]>;
  createHeadline(headline: InsertHeadline, mediaIds?: string[]): Promise<HeadlineWithMedia>;
  updateHeadline(id: string, updates: Partial<InsertHeadline>): Promise<HeadlineWithMedia | undefined>;
  deleteHeadline(id: string): Promise<boolean>;
  
  // Headline media operations
  addMediaToHeadline(headlineId: string, mediaId: string, orderIndex?: number): Promise<boolean>;
  removeMediaFromHeadline(headlineId: string, mediaId: string): Promise<boolean>;
  
  // Like operations
  likeHeadline(userId: string, headlineId: string): Promise<boolean>;
  unlikeHeadline(userId: string, headlineId: string): Promise<boolean>;
  getUserLikes(userId: string): Promise<string[]>;

  // View tracking operations
  incrementViews(headlineId: string): Promise<number>;

  // Gallery operations
  getGalleryCollection(id: string): Promise<GalleryWithMedia | undefined>;
  getGalleryCollections(options?: { featured?: boolean; visible?: boolean; limit?: number; offset?: number }): Promise<GalleryWithMedia[]>;
  createGalleryCollection(gallery: InsertGalleryCollection, mediaIds?: string[]): Promise<GalleryWithMedia>;
  updateGalleryCollection(id: string, updates: Partial<InsertGalleryCollection>): Promise<GalleryWithMedia | undefined>;
  deleteGalleryCollection(id: string): Promise<boolean>;
  
  // Gallery media operations
  addMediaToGallery(galleryId: string, mediaId: string, orderIndex?: number): Promise<boolean>;
  removeMediaFromGallery(galleryId: string, mediaId: string): Promise<boolean>;

  // Sales metrics operations
  getSalesMetric(id: string): Promise<SalesMetric | undefined>;
  getSalesMetrics(options?: { category?: string; period?: string; visible?: boolean; limit?: number; offset?: number }): Promise<SalesMetric[]>;
  createSalesMetric(metric: InsertSalesMetric): Promise<SalesMetric>;
  updateSalesMetric(id: string, updates: Partial<InsertSalesMetric>): Promise<SalesMetric | undefined>;
  deleteSalesMetric(id: string): Promise<boolean>;

  // Sales sections operations (Services and Venues)
  getSalesSection(id: string): Promise<SalesSection | undefined>;
  getSalesSections(options?: { category?: "service" | "venue"; year?: number; market?: "mn" | "national"; visible?: boolean; limit?: number; offset?: number }): Promise<SalesSection[]>;
  createSalesSection(section: InsertSalesSection): Promise<SalesSection>;
  updateSalesSection(id: string, updates: Partial<InsertSalesSection>): Promise<SalesSection | undefined>;
  deleteSalesSection(id: string): Promise<boolean>;

  // Review operations
  getReview(id: string): Promise<Review | undefined>;
  getReviews(options?: { featured?: boolean; visible?: boolean; artistDivision?: string; rating?: number; limit?: number; offset?: number }): Promise<Review[]>;
  createReview(review: InsertReview): Promise<Review>;
  updateReview(id: string, updates: Partial<InsertReview>): Promise<Review | undefined>;
  deleteReview(id: string): Promise<boolean>;

  // Comment operations
  getHeadlineComments(headlineId: string, options?: { visible?: boolean; limit?: number; offset?: number }): Promise<HeadlineComment[]>;
  createHeadlineComment(userId: string | null, comment: InsertHeadlineComment): Promise<HeadlineComment>;
  updateHeadlineComment(id: string, updates: Partial<InsertHeadlineComment>, actorId: string, isAdmin?: boolean): Promise<HeadlineComment | undefined>;
  deleteHeadlineComment(id: string, actorId: string, isAdmin?: boolean): Promise<boolean>;

  // User management operations
  getUserByEmail(email: string): Promise<User | undefined>;
  listUsers(query: UserQuery): Promise<User[]>;
  updateUserRole(id: string, roleData: RoleUpdate, actorId: string): Promise<User | undefined>;
  updateUserStatus(id: string, statusData: StatusUpdate, actorId: string): Promise<User | undefined>;
  activateUser(id: string, actorId: string): Promise<User | undefined>;
  suspendUser(id: string, actorId: string): Promise<User | undefined>;
  updateLastLogin(id: string): Promise<void>;

  // Invite management operations
  createInvite(inviteData: InviteCreate, inviterId: string): Promise<Invite>;
  getInviteByToken(token: string): Promise<Invite | undefined>;
  getInviteByEmail(email: string): Promise<Invite | undefined>;
  acceptInvite(token: string, userId: string): Promise<{ invite: Invite; user: User } | undefined>;
  listInvites(query: { email?: string; limit?: number; offset?: number }): Promise<Invite[]>;
  revokeInvite(id: string, actorId: string): Promise<boolean>;

  // Audit log operations
  createAuditLog(logData: InsertAuditLog): Promise<AuditLog>;
  listAuditLogs(query: AuditQuery): Promise<AuditLog[]>;

  // Weekly content operations
  getCurrentWeek(): Promise<WeeklyPeriod | undefined>;
  getOrCreateCurrentWeek(): Promise<WeeklyPeriod>;
  getWeeklyPeriods(options?: { status?: string; limit?: number; offset?: number }): Promise<WeeklyPeriod[]>;
  createWeeklyPeriod(period: InsertWeeklyPeriod): Promise<WeeklyPeriod>;
  updateWeeklyPeriod(id: string, updates: Partial<InsertWeeklyPeriod>): Promise<WeeklyPeriod | undefined>;
  
  // Content slot operations
  getContentSlots(options?: { type?: string; department?: string; isActive?: boolean }): Promise<ContentSlot[]>;
  getContentSlot(id: string): Promise<ContentSlot | undefined>;
  createContentSlot(slot: InsertContentSlot): Promise<ContentSlot>;
  updateContentSlot(id: string, updates: Partial<InsertContentSlot>): Promise<ContentSlot | undefined>;
  
  // Weekly submission operations
  getWeeklySubmissions(options?: { weekId?: string; slotId?: string; userId?: string; status?: string; limit?: number; offset?: number }): Promise<WeeklySubmission[]>;
  getWeeklySubmission(id: string): Promise<WeeklySubmission | undefined>;
  createWeeklySubmission(submission: InsertWeeklySubmission): Promise<WeeklySubmission>;
  updateWeeklySubmission(id: string, updates: Partial<InsertWeeklySubmission>): Promise<WeeklySubmission | undefined>;
  deleteWeeklySubmission(id: string): Promise<boolean>;
  
  // Weekly submission workflow operations
  submitWeeklyContent(id: string, userId: string): Promise<WeeklySubmission | undefined>;
  approveWeeklySubmission(id: string, approvedBy: string, notes?: string): Promise<WeeklySubmission | undefined>;
  rejectWeeklySubmission(id: string, approvedBy: string, reason: string, notes?: string): Promise<WeeklySubmission | undefined>;
  selectWeeklySubmission(id: string, userId: string): Promise<WeeklySubmission | undefined>;
  
  // Weekly sales snapshots operations
  getWeeklySalesSnapshots(weekId: string): Promise<WeeklySalesSnapshot[]>;
  getWeeklySalesSnapshot(weekId: string, salesSectionId: string): Promise<WeeklySalesSnapshot | undefined>;
  createOrUpdateSalesSnapshot(data: InsertWeeklySalesSnapshot): Promise<WeeklySalesSnapshot>;
  deleteWeeklySalesSnapshot(id: string): Promise<boolean>;
  
  // Sales trend analysis operations
  getSalesWeekOverWeek(weekId: string): Promise<{ currentWeek: WeeklySalesSnapshot[]; previousWeek: WeeklySalesSnapshot[]; }>;
  getSalesYearOverYear(weekId: string, weekNumber: number): Promise<{ currentYear: WeeklySalesSnapshot[]; previousYear: WeeklySalesSnapshot[]; }>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0];
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    // For authentication, we primarily care about email uniqueness
    // If user exists with same email, update their record with new data
    const [user] = await db
      .insert(users)
      .values(userData as any)
      .onConflictDoUpdate({
        target: users.email,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values(insertUser as any).returning();
    return result[0];
  }

  // Media operations
  async getMediaAsset(id: string): Promise<MediaAsset | undefined> {
    const result = await db.select().from(mediaAssets).where(eq(mediaAssets.id, id));
    return result[0];
  }

  async getMediaAssets(options?: { type?: "image" | "video"; visible?: boolean; limit?: number; offset?: number }): Promise<MediaAsset[]> {
    const conditions = [];
    if (options?.type) {
      conditions.push(eq(mediaAssets.type, options.type));
    }
    if (options?.visible !== undefined) {
      conditions.push(eq(mediaAssets.visible, options.visible));
    }
    
    const baseQuery = db.select().from(mediaAssets);
    const whereQuery = conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;
    const orderedQuery = whereQuery.orderBy(desc(mediaAssets.createdAt));
    const limitedQuery = options?.limit ? orderedQuery.limit(options.limit) : orderedQuery;
    const offsetQuery = options?.offset ? limitedQuery.offset(options.offset) : limitedQuery;
    
    return await offsetQuery;
  }

  async createMediaAsset(media: InsertMediaAsset): Promise<MediaAsset> {
    const result = await db.insert(mediaAssets).values(media as any).returning();
    return result[0];
  }

  async updateMediaAsset(id: string, updates: Partial<InsertMediaAsset>): Promise<MediaAsset | undefined> {
    const result = await db.update(mediaAssets)
      .set(updates as any)
      .where(eq(mediaAssets.id, id))
      .returning();
    return result[0];
  }

  async deleteMediaAsset(id: string): Promise<boolean> {
    const result = await db.delete(mediaAssets).where(eq(mediaAssets.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Headline operations
  async getHeadline(id: string): Promise<HeadlineWithMedia | undefined> {
    const headline = await db.select().from(headlines).where(eq(headlines.id, id));
    if (!headline[0]) return undefined;

    const media = await db
      .select({
        media: mediaAssets,
        orderIndex: headlineMedia.orderIndex,
      })
      .from(headlineMedia)
      .innerJoin(mediaAssets, eq(headlineMedia.mediaId, mediaAssets.id))
      .where(eq(headlineMedia.headlineId, id))
      .orderBy(asc(headlineMedia.orderIndex));

    return {
      ...headline[0],
      media: media.map(m => m.media),
    };
  }

  async getHeadlines(options?: {
    department?: string;
    featured?: boolean;
    visible?: boolean;
    limit?: number;
    offset?: number;
    userId?: string;
  }): Promise<HeadlineWithMedia[]> {
    const conditions = [];
    if (options?.department) {
      conditions.push(eq(headlines.department, options.department as any));
    }
    if (options?.featured !== undefined) {
      conditions.push(eq(headlines.featured, options.featured));
    }
    if (options?.visible !== undefined) {
      conditions.push(eq(headlines.visible, options.visible));
    }
    
    const baseQuery = db.select().from(headlines);
    const whereQuery = conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;
    const orderedQuery = whereQuery.orderBy(desc(headlines.createdAt));
    const limitedQuery = options?.limit ? orderedQuery.limit(options.limit) : orderedQuery;
    const offsetQuery = options?.offset ? limitedQuery.offset(options.offset) : limitedQuery;
    
    const headlineResults = await offsetQuery;
    
    // Get user likes if userId provided
    let userLikesMap: Map<string, boolean> = new Map();
    if (options?.userId) {
      const likes = await db
        .select({ headlineId: userLikes.headlineId })
        .from(userLikes)
        .where(eq(userLikes.userId, options.userId));
      likes.forEach(like => userLikesMap.set(like.headlineId, true));
    }

    // Get media for all headlines
    const headlinesWithMedia = await Promise.all(
      headlineResults.map(async (headline) => {
        const media = await db
          .select({
            media: mediaAssets,
            orderIndex: headlineMedia.orderIndex,
          })
          .from(headlineMedia)
          .innerJoin(mediaAssets, eq(headlineMedia.mediaId, mediaAssets.id))
          .where(eq(headlineMedia.headlineId, headline.id))
          .orderBy(asc(headlineMedia.orderIndex));

        return {
          ...headline,
          media: media.map(m => m.media),
          isLiked: userLikesMap.get(headline.id) || false,
        };
      })
    );

    return headlinesWithMedia;
  }

  async createHeadline(headline: InsertHeadline, mediaIds?: string[]): Promise<HeadlineWithMedia> {
    const result = await db.insert(headlines).values(headline as any).returning();
    
    const createdHeadline = result[0];
    
    // Add media associations if provided
    if (mediaIds && mediaIds.length > 0) {
      const mediaAssociations = mediaIds.map((mediaId, index) => ({
        headlineId: createdHeadline.id,
        mediaId,
        orderIndex: index,
      }));
      
      await db.insert(headlineMedia).values(mediaAssociations);
    }
    
    return await this.getHeadline(createdHeadline.id) as HeadlineWithMedia;
  }

  async updateHeadline(id: string, updates: Partial<InsertHeadline>): Promise<HeadlineWithMedia | undefined> {
    const result = await db.update(headlines)
      .set(updates as any)
      .where(eq(headlines.id, id))
      .returning();
    
    if (!result[0]) return undefined;
    
    return await this.getHeadline(id);
  }

  async deleteHeadline(id: string): Promise<boolean> {
    const result = await db.delete(headlines).where(eq(headlines.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Headline media operations
  async addMediaToHeadline(headlineId: string, mediaId: string, orderIndex = 0): Promise<boolean> {
    try {
      await db.insert(headlineMedia).values({
        headlineId,
        mediaId,
        orderIndex,
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  async removeMediaFromHeadline(headlineId: string, mediaId: string): Promise<boolean> {
    const result = await db.delete(headlineMedia)
      .where(and(eq(headlineMedia.headlineId, headlineId), eq(headlineMedia.mediaId, mediaId)));
    return (result.rowCount ?? 0) > 0;
  }

  // Like operations
  async likeHeadline(userId: string, headlineId: string): Promise<boolean> {
    try {
      await db.insert(userLikes).values({ userId, headlineId });
      // Increment likes count
      await db.update(headlines)
        .set({ likes: sql`${headlines.likes} + 1` })
        .where(eq(headlines.id, headlineId));
      return true;
    } catch (error) {
      return false;
    }
  }

  async unlikeHeadline(userId: string, headlineId: string): Promise<boolean> {
    const result = await db.delete(userLikes)
      .where(and(eq(userLikes.userId, userId), eq(userLikes.headlineId, headlineId)));
    
    if ((result.rowCount ?? 0) > 0) {
      // Decrement likes count
      await db.update(headlines)
        .set({ likes: sql`${headlines.likes} - 1` })
        .where(eq(headlines.id, headlineId));
      return true;
    }
    return false;
  }

  async getUserLikes(userId: string): Promise<string[]> {
    const likes = await db
      .select({ headlineId: userLikes.headlineId })
      .from(userLikes)
      .where(eq(userLikes.userId, userId));
    return likes.map(like => like.headlineId);
  }

  // View tracking operations
  async incrementViews(headlineId: string): Promise<number> {
    // First check if headline exists
    const headline = await db.select().from(headlines).where(eq(headlines.id, headlineId));
    if (!headline[0]) {
      throw new Error("Headline not found");
    }

    // Thread-safe increment operation
    const result = await db.update(headlines)
      .set({ views: sql`${headlines.views} + 1` })
      .where(eq(headlines.id, headlineId))
      .returning({ views: headlines.views });
    
    return result[0]?.views || 0;
  }

  // Gallery operations
  async getGalleryCollection(id: string): Promise<GalleryWithMedia | undefined> {
    const gallery = await db.select().from(galleryCollections).where(eq(galleryCollections.id, id));
    if (!gallery[0]) return undefined;

    const media = await db
      .select({
        media: mediaAssets,
        orderIndex: galleryCollectionMedia.orderIndex,
      })
      .from(galleryCollectionMedia)
      .innerJoin(mediaAssets, eq(galleryCollectionMedia.mediaId, mediaAssets.id))
      .where(eq(galleryCollectionMedia.galleryId, id))
      .orderBy(asc(galleryCollectionMedia.orderIndex));

    return {
      ...gallery[0],
      media: media.map(m => m.media),
    };
  }

  async getGalleryCollections(options?: { featured?: boolean; visible?: boolean; limit?: number; offset?: number }): Promise<GalleryWithMedia[]> {
    const conditions = [];
    if (options?.featured !== undefined) {
      conditions.push(eq(galleryCollections.featured, options.featured));
    }
    if (options?.visible !== undefined) {
      conditions.push(eq(galleryCollections.visible, options.visible));
    }
    
    const baseQuery = db.select().from(galleryCollections);
    const whereQuery = conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;
    const orderedQuery = whereQuery.orderBy(desc(galleryCollections.createdAt));
    const limitedQuery = options?.limit ? orderedQuery.limit(options.limit) : orderedQuery;
    const offsetQuery = options?.offset ? limitedQuery.offset(options.offset) : limitedQuery;
    
    const galleryResults = await offsetQuery;

    // Get media for all galleries
    const galleriesWithMedia = await Promise.all(
      galleryResults.map(async (gallery) => {
        const media = await db
          .select({
            media: mediaAssets,
            orderIndex: galleryCollectionMedia.orderIndex,
          })
          .from(galleryCollectionMedia)
          .innerJoin(mediaAssets, eq(galleryCollectionMedia.mediaId, mediaAssets.id))
          .where(eq(galleryCollectionMedia.galleryId, gallery.id))
          .orderBy(asc(galleryCollectionMedia.orderIndex));

        return {
          ...gallery,
          media: media.map(m => m.media),
        };
      })
    );

    return galleriesWithMedia;
  }

  async createGalleryCollection(gallery: InsertGalleryCollection, mediaIds?: string[]): Promise<GalleryWithMedia> {
    const result = await db.insert(galleryCollections).values(gallery as any).returning();
    
    const createdGallery = result[0];
    
    // Add media associations if provided
    if (mediaIds && mediaIds.length > 0) {
      const mediaAssociations = mediaIds.map((mediaId, index) => ({
        galleryId: createdGallery.id,
        mediaId,
        orderIndex: index,
      }));
      
      await db.insert(galleryCollectionMedia).values(mediaAssociations);
    }
    
    return await this.getGalleryCollection(createdGallery.id) as GalleryWithMedia;
  }

  async updateGalleryCollection(id: string, updates: Partial<InsertGalleryCollection>): Promise<GalleryWithMedia | undefined> {
    const result = await db.update(galleryCollections)
      .set(updates as any)
      .where(eq(galleryCollections.id, id))
      .returning();
    
    if (!result[0]) return undefined;
    
    return await this.getGalleryCollection(id);
  }

  async deleteGalleryCollection(id: string): Promise<boolean> {
    const result = await db.delete(galleryCollections).where(eq(galleryCollections.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Gallery media operations
  async addMediaToGallery(galleryId: string, mediaId: string, orderIndex = 0): Promise<boolean> {
    try {
      await db.insert(galleryCollectionMedia).values({
        galleryId,
        mediaId,
        orderIndex,
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  async removeMediaFromGallery(galleryId: string, mediaId: string): Promise<boolean> {
    const result = await db.delete(galleryCollectionMedia)
      .where(and(eq(galleryCollectionMedia.galleryId, galleryId), eq(galleryCollectionMedia.mediaId, mediaId)));
    return (result.rowCount ?? 0) > 0;
  }

  // Sales metrics operations
  async getSalesMetric(id: string): Promise<SalesMetric | undefined> {
    const result = await db.select().from(salesMetrics).where(eq(salesMetrics.id, id));
    return result[0];
  }

  async getSalesMetrics(options?: { category?: string; period?: string; visible?: boolean; limit?: number; offset?: number }): Promise<SalesMetric[]> {
    const conditions = [];
    if (options?.category) {
      conditions.push(eq(salesMetrics.category, options.category as any));
    }
    if (options?.period) {
      conditions.push(eq(salesMetrics.period, options.period));
    }
    if (options?.visible !== undefined) {
      conditions.push(eq(salesMetrics.visible, options.visible));
    }
    
    const baseQuery = db.select().from(salesMetrics);
    const whereQuery = conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;
    const orderedQuery = whereQuery.orderBy(desc(salesMetrics.createdAt));
    const limitedQuery = options?.limit ? orderedQuery.limit(options.limit) : orderedQuery;
    const offsetQuery = options?.offset ? limitedQuery.offset(options.offset) : limitedQuery;
    
    return await offsetQuery;
  }

  async createSalesMetric(metric: InsertSalesMetric): Promise<SalesMetric> {
    const result = await db.insert(salesMetrics).values(metric as any).returning();
    return result[0];
  }

  async updateSalesMetric(id: string, updates: Partial<InsertSalesMetric>): Promise<SalesMetric | undefined> {
    const result = await db.update(salesMetrics)
      .set(updates as any)
      .where(eq(salesMetrics.id, id))
      .returning();
    return result[0];
  }

  async deleteSalesMetric(id: string): Promise<boolean> {
    const result = await db.delete(salesMetrics).where(eq(salesMetrics.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Sales sections operations (Services and Venues)
  async getSalesSection(id: string): Promise<SalesSection | undefined> {
    const result = await db.select().from(salesSections).where(eq(salesSections.id, id));
    return result[0];
  }

  async getSalesSections(options?: { category?: "service" | "venue"; year?: number; market?: "mn" | "national"; visible?: boolean; limit?: number; offset?: number }): Promise<SalesSection[]> {
    const conditions = [];
    if (options?.category) {
      conditions.push(eq(salesSections.category, options.category));
    }
    if (options?.year) {
      conditions.push(eq(salesSections.year, options.year));
    }
    if (options?.market) {
      conditions.push(eq(salesSections.market, options.market));
    }
    if (options?.visible !== undefined) {
      conditions.push(eq(salesSections.visible, options.visible));
    }
    
    const baseQuery = db.select().from(salesSections);
    const whereQuery = conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;
    const orderedQuery = whereQuery.orderBy(asc(salesSections.label)); // Sort by label for consistent ordering
    const limitedQuery = options?.limit ? orderedQuery.limit(options.limit) : orderedQuery;
    const offsetQuery = options?.offset ? limitedQuery.offset(options.offset) : limitedQuery;
    
    return await offsetQuery;
  }

  async createSalesSection(section: InsertSalesSection): Promise<SalesSection> {
    const result = await db.insert(salesSections).values(section as any).returning();
    return result[0];
  }

  async updateSalesSection(id: string, updates: Partial<InsertSalesSection>): Promise<SalesSection | undefined> {
    const result = await db.update(salesSections)
      .set({
        ...updates,
        updatedAt: new Date(),
      } as any)
      .where(eq(salesSections.id, id))
      .returning();
    return result[0];
  }

  async deleteSalesSection(id: string): Promise<boolean> {
    const result = await db.delete(salesSections).where(eq(salesSections.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Review operations
  async getReview(id: string): Promise<Review | undefined> {
    const result = await db.select().from(reviews).where(eq(reviews.id, id));
    return result[0];
  }

  async getReviews(options?: { featured?: boolean; visible?: boolean; artistDivision?: string; rating?: number; limit?: number; offset?: number }): Promise<Review[]> {
    const conditions = [];
    if (options?.featured !== undefined) {
      conditions.push(eq(reviews.featured, options.featured));
    }
    if (options?.visible !== undefined) {
      conditions.push(eq(reviews.visible, options.visible));
    }
    if (options?.artistDivision) {
      conditions.push(eq(reviews.artistDivision, options.artistDivision));
    }
    if (options?.rating) {
      conditions.push(eq(reviews.rating, options.rating));
    }
    
    const baseQuery = db.select().from(reviews);
    const whereQuery = conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;
    const orderedQuery = whereQuery.orderBy(desc(reviews.createdAt));
    const limitedQuery = options?.limit ? orderedQuery.limit(options.limit) : orderedQuery;
    const offsetQuery = options?.offset ? limitedQuery.offset(options.offset) : limitedQuery;
    
    return await offsetQuery;
  }

  async createReview(review: InsertReview): Promise<Review> {
    const result = await db.insert(reviews).values(review as any).returning();
    return result[0];
  }

  async updateReview(id: string, updates: Partial<InsertReview>): Promise<Review | undefined> {
    const result = await db.update(reviews)
      .set(updates as any)
      .where(eq(reviews.id, id))
      .returning();
    return result[0];
  }

  async deleteReview(id: string): Promise<boolean> {
    const result = await db.delete(reviews).where(eq(reviews.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Comment operations
  async getHeadlineComments(headlineId: string, options?: { visible?: boolean; limit?: number; offset?: number }): Promise<HeadlineComment[]> {
    const conditions = [eq(headlineComments.headlineId, headlineId)];
    
    if (options?.visible !== undefined) {
      conditions.push(eq(headlineComments.visible, options.visible));
    }
    
    const baseQuery = db.select().from(headlineComments);
    const whereQuery = baseQuery.where(and(...conditions));
    const orderedQuery = whereQuery.orderBy(desc(headlineComments.createdAt));
    const limitedQuery = options?.limit ? orderedQuery.limit(options.limit) : orderedQuery;
    const offsetQuery = options?.offset ? limitedQuery.offset(options.offset) : limitedQuery;
    
    return await offsetQuery;
  }

  async createHeadlineComment(userId: string | null, comment: InsertHeadlineComment): Promise<HeadlineComment> {
    // Use a transaction to create comment and increment counter
    const result = await db.transaction(async (tx) => {
      const [newComment] = await tx.insert(headlineComments).values({
        ...comment,
        userId
      } as any).returning();
      
      // Increment the comment count on the headline
      await tx.update(headlines)
        .set({ 
          commentCount: sql`${headlines.commentCount} + 1`,
          updatedAt: new Date()
        })
        .where(eq(headlines.id, comment.headlineId));
      
      return newComment;
    });
    
    return result;
  }

  async updateHeadlineComment(id: string, updates: Partial<InsertHeadlineComment>, actorId: string, isAdmin?: boolean): Promise<HeadlineComment | undefined> {
    // First check if the comment exists and if user has permission
    const existingComment = await db.select().from(headlineComments).where(eq(headlineComments.id, id));
    if (!existingComment.length) {
      return undefined;
    }
    
    const comment = existingComment[0];
    
    // Check ownership - only comment owner or admin can update
    if (!isAdmin && comment.userId !== actorId) {
      return undefined;
    }
    
    const result = await db.update(headlineComments)
      .set({
        ...updates,
        updatedAt: new Date()
      } as any)
      .where(eq(headlineComments.id, id))
      .returning();
      
    return result[0];
  }

  async deleteHeadlineComment(id: string, actorId: string, isAdmin?: boolean): Promise<boolean> {
    // First check if the comment exists and get its headlineId
    const existingComment = await db.select().from(headlineComments).where(eq(headlineComments.id, id));
    if (!existingComment.length) {
      return false;
    }
    
    const comment = existingComment[0];
    
    // Check ownership - only comment owner or admin can delete
    if (!isAdmin && comment.userId !== actorId) {
      return false;
    }
    
    // Use transaction to delete comment and decrement counter
    const success = await db.transaction(async (tx) => {
      const deleteResult = await tx.delete(headlineComments).where(eq(headlineComments.id, id));
      
      if ((deleteResult.rowCount ?? 0) > 0) {
        // Decrement the comment count on the headline
        await tx.update(headlines)
          .set({ 
            commentCount: sql`GREATEST(${headlines.commentCount} - 1, 0)`, // Ensure count doesn't go negative
            updatedAt: new Date()
          })
          .where(eq(headlines.id, comment.headlineId));
        
        return true;
      }
      return false;
    });
    
    return success;
  }

  // User management operations
  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email));
    return result[0];
  }

  async listUsers(query: UserQuery): Promise<User[]> {
    const conditions = [];
    
    // Search by name or email
    if (query.q) {
      const searchTerm = `%${query.q}%`;
      conditions.push(
        or(
          ilike(users.firstName, searchTerm),
          ilike(users.lastName, searchTerm),
          ilike(users.email, searchTerm)
        )
      );
    }
    
    // Filter by role
    if (query.role) {
      conditions.push(eq(users.role, query.role));
    }
    
    // Filter by status
    if (query.status) {
      conditions.push(eq(users.status, query.status));
    }
    
    const baseQuery = db.select().from(users);
    const whereQuery = conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;
    const orderedQuery = whereQuery.orderBy(desc(users.createdAt));
    const limitedQuery = orderedQuery.limit(query.limit || 20);
    const offsetQuery = limitedQuery.offset(query.offset || 0);
    
    return await offsetQuery;
  }

  async updateUserRole(id: string, roleData: RoleUpdate, actorId: string): Promise<User | undefined> {
    const result = await db.transaction(async (tx) => {
      // Update user role
      const updated = await tx.update(users)
        .set({
          role: roleData.role,
          // Update isAdmin for backward compatibility
          isAdmin: roleData.role === 'admin',
          updatedAt: new Date()
        })
        .where(eq(users.id, id))
        .returning();
      
      if (updated.length > 0) {
        // Create audit log
        await tx.insert(auditLogs).values({
          actorId,
          action: 'user_role_changed',
          entityType: 'user',
          entityId: id,
          metadata: { newRole: roleData.role }
        });
        
        return updated[0];
      }
      return undefined;
    });
    
    return result;
  }

  async updateUserStatus(id: string, statusData: StatusUpdate, actorId: string): Promise<User | undefined> {
    const result = await db.transaction(async (tx) => {
      const updated = await tx.update(users)
        .set({
          status: statusData.status,
          updatedAt: new Date()
        })
        .where(eq(users.id, id))
        .returning();
      
      if (updated.length > 0) {
        await tx.insert(auditLogs).values({
          actorId,
          action: 'user_status_changed',
          entityType: 'user',
          entityId: id,
          metadata: { newStatus: statusData.status }
        });
        
        return updated[0];
      }
      return undefined;
    });
    
    return result;
  }

  async activateUser(id: string, actorId: string): Promise<User | undefined> {
    return this.updateUserStatus(id, { status: 'active' }, actorId);
  }

  async suspendUser(id: string, actorId: string): Promise<User | undefined> {
    return this.updateUserStatus(id, { status: 'suspended' }, actorId);
  }

  async updateLastLogin(id: string): Promise<void> {
    await db.update(users)
      .set({ 
        lastLoginAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(users.id, id));
  }

  // Invite management operations
  async createInvite(inviteData: InviteCreate, inviterId: string): Promise<Invite> {
    // Generate secure token
    const token = randomBytes(32).toString('hex');
    
    // Set expiration (7 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    
    const result = await db.transaction(async (tx) => {
      // First, delete any existing pending invites for this email to allow re-invites
      await tx.delete(invites)
        .where(and(
          eq(invites.email, inviteData.email),
          isNull(invites.acceptedAt)
        ));
      
      const invite = await tx.insert(invites).values({
        email: inviteData.email,
        role: inviteData.role,
        inviterId,
        token,
        expiresAt
      }).returning();
      
      // Create audit log
      await tx.insert(auditLogs).values({
        actorId: inviterId,
        action: 'invite_sent',
        entityType: 'invite',
        entityId: invite[0].id,
        metadata: { email: inviteData.email, role: inviteData.role }
      });
      
      return invite[0];
    });
    
    return result;
  }

  async getInviteByToken(token: string): Promise<Invite | undefined> {
    const result = await db.select().from(invites)
      .where(and(
        eq(invites.token, token),
        gt(invites.expiresAt, new Date()),
        isNull(invites.acceptedAt)
      ));
    return result[0];
  }

  async getInviteByEmail(email: string): Promise<Invite | undefined> {
    const result = await db.select().from(invites)
      .where(and(
        eq(invites.email, email),
        gt(invites.expiresAt, new Date()),
        isNull(invites.acceptedAt)
      ))
      .orderBy(desc(invites.createdAt));
    return result[0];
  }

  async acceptInvite(token: string, userId: string): Promise<{ invite: Invite; user: User } | undefined> {
    const invite = await this.getInviteByToken(token);
    if (!invite) return undefined;
    
    const result = await db.transaction(async (tx) => {
      // Mark invite as accepted
      const acceptedInvite = await tx.update(invites)
        .set({ acceptedAt: new Date() })
        .where(eq(invites.id, invite.id))
        .returning();
      
      // Update user role and status
      const updatedUser = await tx.update(users)
        .set({
          role: invite.role,
          status: 'active',
          isAdmin: invite.role === 'admin',
          updatedAt: new Date()
        })
        .where(eq(users.id, userId))
        .returning();
      
      // Create audit log
      await tx.insert(auditLogs).values({
        actorId: userId,
        action: 'invite_accepted',
        entityType: 'invite',
        entityId: invite.id,
        metadata: { email: invite.email, role: invite.role }
      });
      
      return {
        invite: acceptedInvite[0],
        user: updatedUser[0]
      };
    });
    
    return result;
  }

  async listInvites(query: { email?: string; limit?: number; offset?: number }): Promise<Invite[]> {
    const conditions = [];
    
    if (query.email) {
      conditions.push(eq(invites.email, query.email));
    }
    
    // Only show pending invites (not expired or accepted)
    conditions.push(
      and(
        gt(invites.expiresAt, new Date()),
        isNull(invites.acceptedAt)
      )
    );
    
    // Join with users table to get inviter information
    const baseQuery = db.select({
      id: invites.id,
      email: invites.email,
      role: invites.role,
      inviterId: invites.inviterId,
      token: invites.token,
      expiresAt: invites.expiresAt,
      acceptedAt: invites.acceptedAt,
      createdAt: invites.createdAt,
      // Include inviter information
      invitedBy: {
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
      }
    }).from(invites)
      .leftJoin(users, eq(invites.inviterId, users.id));
      
    const whereQuery = conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;
    const orderedQuery = whereQuery.orderBy(desc(invites.createdAt));
    const limitedQuery = orderedQuery.limit(query.limit || 20);
    const offsetQuery = limitedQuery.offset(query.offset || 0);
    
    return await offsetQuery;
  }

  async revokeInvite(id: string, actorId: string): Promise<boolean> {
    const result = await db.transaction(async (tx) => {
      // Mark invite as expired by setting expiresAt to past
      const revoked = await tx.update(invites)
        .set({ expiresAt: new Date(0) }) // Set to epoch time
        .where(eq(invites.id, id))
        .returning();
      
      if (revoked.length > 0) {
        await tx.insert(auditLogs).values({
          actorId,
          action: 'invite_revoked',
          entityType: 'invite',
          entityId: id,
          metadata: { email: revoked[0].email }
        });
        
        return true;
      }
      
      return false;
    });
    
    return result;
  }

  // Audit log operations
  async createAuditLog(logData: InsertAuditLog): Promise<AuditLog> {
    const result = await db.insert(auditLogs).values(logData as any).returning();
    return result[0];
  }

  async listAuditLogs(query: AuditQuery): Promise<AuditLog[]> {
    const conditions = [];
    
    if (query.entityType) {
      conditions.push(eq(auditLogs.entityType, query.entityType));
    }
    
    if (query.entityId) {
      conditions.push(eq(auditLogs.entityId, query.entityId));
    }
    
    if (query.actorId) {
      conditions.push(eq(auditLogs.actorId, query.actorId));
    }
    
    const baseQuery = db.select().from(auditLogs);
    const whereQuery = conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;
    const orderedQuery = whereQuery.orderBy(desc(auditLogs.createdAt));
    const limitedQuery = orderedQuery.limit(query.limit || 50);
    const offsetQuery = limitedQuery.offset(query.offset || 0);
    
    return await offsetQuery;
  }

  // Weekly content operations
  async getCurrentWeek(): Promise<WeeklyPeriod | undefined> {
    const result = await db.select().from(weeklyPeriods)
      .where(eq(weeklyPeriods.isActive, true))
      .limit(1);
    return result[0];
  }

  async getOrCreateCurrentWeek(): Promise<WeeklyPeriod> {
    // Check if there's already an active week
    const existingWeek = await this.getCurrentWeek();
    if (existingWeek) {
      return existingWeek;
    }

    // Get the current Monday-Sunday week
    const now = new Date();
    const monday = new Date(now);
    monday.setDate(now.getDate() - now.getDay() + 1); // Get Monday
    monday.setHours(0, 0, 0, 0);
    
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6); // Get Sunday
    sunday.setHours(23, 59, 59, 999);

    // Calculate ISO week number
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const weekNumber = Math.ceil(((now.getTime() - startOfYear.getTime()) / 86400000 + startOfYear.getDay() + 1) / 7);

    const weekTitle = `Week of ${monday.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`;

    const newWeek = await this.createWeeklyPeriod({
      year: now.getFullYear(),
      weekNumber,
      startDate: monday,
      endDate: sunday,
      status: 'active',
      title: weekTitle,
      isActive: true,
    });

    return newWeek;
  }

  async getWeeklyPeriods(options?: { status?: string; limit?: number; offset?: number }): Promise<WeeklyPeriod[]> {
    const conditions = [];
    if (options?.status) {
      conditions.push(eq(weeklyPeriods.status, options.status as any));
    }
    
    const baseQuery = db.select().from(weeklyPeriods);
    const whereQuery = conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;
    const orderedQuery = whereQuery.orderBy(desc(weeklyPeriods.startDate));
    const limitedQuery = options?.limit ? orderedQuery.limit(options.limit) : orderedQuery;
    const offsetQuery = options?.offset ? limitedQuery.offset(options.offset) : limitedQuery;
    
    return await offsetQuery;
  }

  async createWeeklyPeriod(period: InsertWeeklyPeriod): Promise<WeeklyPeriod> {
    // If this is being marked as active, deactivate all other periods first
    if (period.isActive) {
      await db.update(weeklyPeriods).set({ isActive: false }).where(eq(weeklyPeriods.isActive, true));
    }
    
    const result = await db.insert(weeklyPeriods).values(period as any).returning();
    return result[0];
  }

  async updateWeeklyPeriod(id: string, updates: Partial<InsertWeeklyPeriod>): Promise<WeeklyPeriod | undefined> {
    // If this is being marked as active, deactivate all other periods first
    if (updates.isActive) {
      await db.update(weeklyPeriods).set({ isActive: false }).where(eq(weeklyPeriods.isActive, true));
    }
    
    const result = await db.update(weeklyPeriods)
      .set(updates as any)
      .where(eq(weeklyPeriods.id, id))
      .returning();
    return result[0];
  }
  
  // Content slot operations
  async getContentSlots(options?: { type?: string; department?: string; isActive?: boolean }): Promise<ContentSlot[]> {
    const conditions = [];
    if (options?.type) {
      conditions.push(eq(contentSlots.type, options.type as any));
    }
    if (options?.department) {
      conditions.push(eq(contentSlots.department, options.department as any));
    }
    if (options?.isActive !== undefined) {
      conditions.push(eq(contentSlots.isActive, options.isActive));
    }
    
    const baseQuery = db.select().from(contentSlots);
    const whereQuery = conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;
    const orderedQuery = whereQuery.orderBy(asc(contentSlots.displayOrder));
    
    return await orderedQuery;
  }

  async getContentSlot(id: string): Promise<ContentSlot | undefined> {
    const result = await db.select().from(contentSlots).where(eq(contentSlots.id, id));
    return result[0];
  }

  async createContentSlot(slot: InsertContentSlot): Promise<ContentSlot> {
    const result = await db.insert(contentSlots).values(slot as any).returning();
    return result[0];
  }

  async updateContentSlot(id: string, updates: Partial<InsertContentSlot>): Promise<ContentSlot | undefined> {
    const result = await db.update(contentSlots)
      .set(updates as any)
      .where(eq(contentSlots.id, id))
      .returning();
    return result[0];
  }
  
  // Weekly submission operations
  async getWeeklySubmissions(options?: { weekId?: string; slotId?: string; userId?: string; status?: string; limit?: number; offset?: number }): Promise<WeeklySubmission[]> {
    const conditions = [];
    if (options?.weekId) {
      conditions.push(eq(weeklySubmissions.weekId, options.weekId));
    }
    if (options?.slotId) {
      conditions.push(eq(weeklySubmissions.slotId, options.slotId));
    }
    if (options?.userId) {
      conditions.push(eq(weeklySubmissions.userId, options.userId));
    }
    if (options?.status) {
      conditions.push(eq(weeklySubmissions.status, options.status as any));
    }
    
    const baseQuery = db.select().from(weeklySubmissions);
    const whereQuery = conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;
    const orderedQuery = whereQuery.orderBy(desc(weeklySubmissions.createdAt));
    const limitedQuery = options?.limit ? orderedQuery.limit(options.limit) : orderedQuery;
    const offsetQuery = options?.offset ? limitedQuery.offset(options.offset) : limitedQuery;
    
    return await offsetQuery;
  }

  async getWeeklySubmission(id: string): Promise<WeeklySubmission | undefined> {
    const result = await db.select().from(weeklySubmissions).where(eq(weeklySubmissions.id, id));
    return result[0];
  }

  async createWeeklySubmission(submission: InsertWeeklySubmission): Promise<WeeklySubmission> {
    const result = await db.insert(weeklySubmissions).values(submission as any).returning();
    return result[0];
  }

  async updateWeeklySubmission(id: string, updates: Partial<InsertWeeklySubmission>): Promise<WeeklySubmission | undefined> {
    const result = await db.update(weeklySubmissions)
      .set({ ...updates, updatedAt: new Date() } as any)
      .where(eq(weeklySubmissions.id, id))
      .returning();
    return result[0];
  }

  async deleteWeeklySubmission(id: string): Promise<boolean> {
    const result = await db.delete(weeklySubmissions).where(eq(weeklySubmissions.id, id));
    return (result.rowCount ?? 0) > 0;
  }
  
  // Weekly submission workflow operations
  async submitWeeklyContent(id: string, userId: string): Promise<WeeklySubmission | undefined> {
    const result = await db.update(weeklySubmissions)
      .set({
        status: 'submitted',
        submittedAt: new Date(),
        updatedAt: new Date(),
      } as any)
      .where(and(eq(weeklySubmissions.id, id), eq(weeklySubmissions.userId, userId)))
      .returning();
    return result[0];
  }

  async approveWeeklySubmission(id: string, approvedBy: string, notes?: string): Promise<WeeklySubmission | undefined> {
    const result = await db.update(weeklySubmissions)
      .set({
        status: 'approved',
        approvedBy,
        approvedAt: new Date(),
        notes,
        updatedAt: new Date(),
      } as any)
      .where(eq(weeklySubmissions.id, id))
      .returning();
    return result[0];
  }

  async rejectWeeklySubmission(id: string, approvedBy: string, reason: string, notes?: string): Promise<WeeklySubmission | undefined> {
    const result = await db.update(weeklySubmissions)
      .set({
        status: 'rejected',
        approvedBy,
        rejectionReason: reason,
        notes,
        updatedAt: new Date(),
      } as any)
      .where(eq(weeklySubmissions.id, id))
      .returning();
    return result[0];
  }

  async selectWeeklySubmission(id: string, userId: string): Promise<WeeklySubmission | undefined> {
    // First, unselect all other submissions for the same week/slot
    const submission = await this.getWeeklySubmission(id);
    if (!submission) return undefined;

    await db.update(weeklySubmissions)
      .set({ isSelected: false, updatedAt: new Date() } as any)
      .where(and(
        eq(weeklySubmissions.weekId, submission.weekId),
        eq(weeklySubmissions.slotId, submission.slotId),
      ));

    // Then select this one
    const result = await db.update(weeklySubmissions)
      .set({
        isSelected: true,
        status: 'published',
        updatedAt: new Date(),
      } as any)
      .where(eq(weeklySubmissions.id, id))
      .returning();
    return result[0];
  }
  
  // Weekly sales snapshots operations
  async getWeeklySalesSnapshots(weekId: string): Promise<WeeklySalesSnapshot[]> {
    const result = await db.select().from(weeklySalesSnapshots)
      .where(eq(weeklySalesSnapshots.weekId, weekId))
      .orderBy(asc(weeklySalesSnapshots.salesSectionId));
    return result;
  }

  async getWeeklySalesSnapshot(weekId: string, salesSectionId: string): Promise<WeeklySalesSnapshot | undefined> {
    const result = await db.select().from(weeklySalesSnapshots)
      .where(and(
        eq(weeklySalesSnapshots.weekId, weekId),
        eq(weeklySalesSnapshots.salesSectionId, salesSectionId)
      ))
      .limit(1);
    return result[0];
  }

  async createOrUpdateSalesSnapshot(data: InsertWeeklySalesSnapshot): Promise<WeeklySalesSnapshot> {
    // Check if record already exists
    const existing = await this.getWeeklySalesSnapshot(data.weekId, data.salesSectionId);
    
    if (existing) {
      // Update existing record
      const result = await db.update(weeklySalesSnapshots)
        .set({ 
          dealCount: data.dealCount,
          updatedAt: new Date() 
        } as any)
        .where(and(
          eq(weeklySalesSnapshots.weekId, data.weekId),
          eq(weeklySalesSnapshots.salesSectionId, data.salesSectionId)
        ))
        .returning();
      return result[0];
    } else {
      // Create new record
      const result = await db.insert(weeklySalesSnapshots)
        .values(data as any)
        .returning();
      return result[0];
    }
  }

  async deleteWeeklySalesSnapshot(id: string): Promise<boolean> {
    const result = await db.delete(weeklySalesSnapshots).where(eq(weeklySalesSnapshots.id, id));
    return (result.rowCount ?? 0) > 0;
  }
  
  // Sales trend analysis operations
  async getSalesWeekOverWeek(weekId: string): Promise<{ currentWeek: WeeklySalesSnapshot[]; previousWeek: WeeklySalesSnapshot[]; }> {
    const currentWeek = await this.getWeeklySalesSnapshots(weekId);
    
    // Get the previous week's data
    const weekPeriod = await db.select().from(weeklyPeriods)
      .where(eq(weeklyPeriods.id, weekId))
      .limit(1);
    
    if (!weekPeriod.length) {
      return { currentWeek, previousWeek: [] };
    }
    
    const currentWeekData = weekPeriod[0];
    const previousWeekNumber = currentWeekData.weekNumber - 1;
    const year = previousWeekNumber < 1 ? currentWeekData.year - 1 : currentWeekData.year;
    const adjustedWeekNumber = previousWeekNumber < 1 ? 52 : previousWeekNumber;
    
    const previousWeekPeriod = await db.select().from(weeklyPeriods)
      .where(and(
        eq(weeklyPeriods.year, year),
        eq(weeklyPeriods.weekNumber, adjustedWeekNumber)
      ))
      .limit(1);
    
    const previousWeek = previousWeekPeriod.length 
      ? await this.getWeeklySalesSnapshots(previousWeekPeriod[0].id)
      : [];
    
    return { currentWeek, previousWeek };
  }

  async getSalesYearOverYear(weekId: string, weekNumber: number): Promise<{ currentYear: WeeklySalesSnapshot[]; previousYear: WeeklySalesSnapshot[]; }> {
    const currentYear = await this.getWeeklySalesSnapshots(weekId);
    
    // Get the same week from the previous year
    const weekPeriod = await db.select().from(weeklyPeriods)
      .where(eq(weeklyPeriods.id, weekId))
      .limit(1);
    
    if (!weekPeriod.length) {
      return { currentYear, previousYear: [] };
    }
    
    const currentWeekData = weekPeriod[0];
    const previousYear = currentWeekData.year - 1;
    
    const previousYearWeekPeriod = await db.select().from(weeklyPeriods)
      .where(and(
        eq(weeklyPeriods.year, previousYear),
        eq(weeklyPeriods.weekNumber, weekNumber)
      ))
      .limit(1);
    
    const previousYearData = previousYearWeekPeriod.length 
      ? await this.getWeeklySalesSnapshots(previousYearWeekPeriod[0].id)
      : [];
    
    return { currentYear, previousYear: previousYearData };
  }
}

export const storage = new DatabaseStorage();
