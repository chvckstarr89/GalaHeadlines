import { and, eq, desc, asc, count, sql } from "drizzle-orm";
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
  users,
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
} from "@shared/schema";

export interface IStorage {
  // User operations (Replit Auth compatible)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  createUser(user: InsertUser): Promise<User>;
  getUsers(options?: {
    isAdmin?: boolean;
    limit?: number;
    offset?: number;
    search?: string; // Search by name or email
    sortBy?: "createdAt" | "lastLoginAt" | "lastActiveAt" | "pageViews" | "sessionCount";
    sortOrder?: "asc" | "desc";
  }): Promise<User[]>;
  getUsersCount(options?: { isAdmin?: boolean; search?: string }): Promise<number>;
  updateUserRole(id: string, isAdmin: boolean): Promise<User | undefined>;
  getUserAnalytics(): Promise<{
    totalUsers: number;
    adminUsers: number;
    activeUsers: number; // Users who logged in within last 30 days
    totalPageViews: number;
    totalSessions: number;
    averagePageViewsPerUser: number;
    averageSessionsPerUser: number;
  }>;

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

  // User engagement tracking operations
  updateUserActivity(userId: string): Promise<boolean>; // Updates lastActiveAt and increments pageViews
  updateUserLogin(userId: string): Promise<boolean>; // Updates lastLoginAt and increments sessionCount
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0];
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData as any)
      .onConflictDoUpdate({
        target: users.id,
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

  async getUsers(options?: {
    isAdmin?: boolean;
    limit?: number;
    offset?: number;
    search?: string;
    sortBy?: "createdAt" | "lastLoginAt" | "lastActiveAt" | "pageViews" | "sessionCount";
    sortOrder?: "asc" | "desc";
  }): Promise<User[]> {
    const conditions = [];
    
    if (options?.isAdmin !== undefined) {
      conditions.push(eq(users.isAdmin, options.isAdmin));
    }
    
    if (options?.search) {
      const searchTerm = `%${options.search}%`;
      conditions.push(
        sql`(${users.firstName} ILIKE ${searchTerm} OR ${users.lastName} ILIKE ${searchTerm} OR ${users.email} ILIKE ${searchTerm})`
      );
    }
    
    const baseQuery = db.select().from(users);
    const whereQuery = conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;
    
    // Apply sorting
    const orderedQuery = options?.sortBy 
      ? whereQuery.orderBy(options?.sortOrder === "asc" ? asc(users[options.sortBy]) : desc(users[options.sortBy]))
      : whereQuery.orderBy(desc(users.createdAt));
    
    // Apply pagination
    const limitedQuery = options?.limit ? orderedQuery.limit(options.limit) : orderedQuery;
    const offsetQuery = options?.offset ? limitedQuery.offset(options.offset) : limitedQuery;
    
    return await offsetQuery;
  }

  async getUsersCount(options?: { isAdmin?: boolean; search?: string }): Promise<number> {
    const conditions = [];
    
    if (options?.isAdmin !== undefined) {
      conditions.push(eq(users.isAdmin, options.isAdmin));
    }
    
    if (options?.search) {
      const searchTerm = `%${options.search}%`;
      conditions.push(
        sql`(${users.firstName} ILIKE ${searchTerm} OR ${users.lastName} ILIKE ${searchTerm} OR ${users.email} ILIKE ${searchTerm})`
      );
    }
    
    const baseQuery = db.select({ count: count() }).from(users);
    const whereQuery = conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;
    
    const result = await whereQuery;
    return result[0].count;
  }

  async updateUserRole(id: string, isAdmin: boolean): Promise<User | undefined> {
    const result = await db
      .update(users)
      .set({ 
        isAdmin,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    return result[0];
  }

  async getUserAnalytics(): Promise<{
    totalUsers: number;
    adminUsers: number;
    activeUsers: number;
    totalPageViews: number;
    totalSessions: number;
    averagePageViewsPerUser: number;
    averageSessionsPerUser: number;
  }> {
    // Get basic counts
    const totalUsersResult = await db.select({ count: count() }).from(users);
    const totalUsers = totalUsersResult[0].count;
    
    const adminUsersResult = await db.select({ count: count() }).from(users).where(eq(users.isAdmin, true));
    const adminUsers = adminUsersResult[0].count;
    
    // Get active users (logged in within last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const activeUsersResult = await db
      .select({ count: count() })
      .from(users)
      .where(sql`${users.lastLoginAt} >= ${thirtyDaysAgo}`);
    const activeUsers = activeUsersResult[0].count;
    
    // Get engagement totals
    const engagementResult = await db
      .select({
        totalPageViews: sql<number>`COALESCE(SUM(${users.pageViews}), 0)`,
        totalSessions: sql<number>`COALESCE(SUM(${users.sessionCount}), 0)`,
      })
      .from(users);
    
    const { totalPageViews, totalSessions } = engagementResult[0];
    
    return {
      totalUsers,
      adminUsers,
      activeUsers,
      totalPageViews,
      totalSessions,
      averagePageViewsPerUser: totalUsers > 0 ? totalPageViews / totalUsers : 0,
      averageSessionsPerUser: totalUsers > 0 ? totalSessions / totalUsers : 0,
    };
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

  // User engagement tracking operations
  async updateUserActivity(userId: string): Promise<boolean> {
    try {
      const result = await db
        .update(users)
        .set({
          lastActiveAt: new Date(),
          pageViews: sql`${users.pageViews} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId));
      
      return (result.rowCount ?? 0) > 0;
    } catch (error) {
      console.error("Error updating user activity:", error);
      return false;
    }
  }

  async updateUserLogin(userId: string): Promise<boolean> {
    try {
      const result = await db
        .update(users)
        .set({
          lastLoginAt: new Date(),
          sessionCount: sql`${users.sessionCount} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId));
      
      return (result.rowCount ?? 0) > 0;
    } catch (error) {
      console.error("Error updating user login:", error);
      return false;
    }
  }
}

export const storage = new DatabaseStorage();
