import express, { type Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import fs from 'fs';
import path from 'path';
import { storage } from "./storage";
import { setupAuth, isAuthenticated, isAdmin, requireAdmin, requireAdminWithCSRF, requireRole } from "./replitAuth";
import {
  insertHeadlineSchema,
  insertGalleryCollectionSchema,
  insertSalesMetricSchema,
  insertSalesSectionSchema,
  insertReviewSchema,
  insertMediaAssetSchema,
  insertHeadlineCommentSchema,
  uploadSignRequestSchema,
  uploadCompleteRequestSchema,
  vimeoUploadRequestSchema,
  insertInviteSchema,
  roleUpdateSchema,
  statusUpdateSchema,
  insertWeeklyPeriodSchema,
  insertContentSlotSchema,
  insertWeeklySubmissionSchema,
  insertWeeklySalesSnapshotSchema,
} from "@shared/schema";
import { z } from "zod";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { initWebSocketManager, getWebSocketManager } from "./websocketManager";

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup multer for file uploads
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB limit
    },
  });

  // Redirect only localhost/127.0.0.1 to canonical domain for stable sessions
  if (process.env.REPLIT_DOMAINS) {
    const canonicalDomain = process.env.REPLIT_DOMAINS.split(',')[0].trim();
    app.use((req, res, next) => {
      const hostname = req.hostname;
      if (hostname === 'localhost' || hostname === '127.0.0.1') {
        const redirectUrl = `https://${canonicalDomain}${req.originalUrl}`;
        console.log(`Redirecting ${hostname} to ${canonicalDomain}`);
        return res.redirect(301, redirectUrl);
      }
      next();
    });
  }

  // Setup authentication
  await setupAuth(app);

  // Alias routes for testing compatibility 
  app.get('/login', (req, res) => res.redirect('/api/login'));
  app.get('/logout', (req, res) => res.redirect('/api/logout'));

  // Auth routes
  // Add a public check endpoint that doesn't require authentication
  app.get('/api/auth/check', async (req: any, res) => {
    // Comprehensive anti-cache headers
    res.set('Cache-Control', 'private, no-store, max-age=0, must-revalidate');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    res.set('Surrogate-Control', 'no-store');
    res.set('Vary', 'Cookie');
    res.removeHeader('ETag');
    
    if (req.isAuthenticated()) {
      try {
        const userId = req.user.claims.sub;
        const user = await storage.getUser(userId);
        res.json({ authenticated: true, user });
      } catch (error) {
        res.json({ authenticated: false });
      }
    } else {
      res.json({ authenticated: false });
    }
  });

  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    // Comprehensive anti-cache headers
    res.set('Cache-Control', 'private, no-store, max-age=0, must-revalidate');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    res.set('Surrogate-Control', 'no-store');
    res.set('Vary', 'Cookie');
    res.removeHeader('ETag');
    
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // HEADLINES ROUTES
  // GET /api/headlines - Authenticated route to fetch headlines (admin sees all)
  app.get('/api/headlines', isAuthenticated, async (req: any, res) => {
    try {
      const {
        department,
        featured,
        limit = 50,
        offset = 0,
        userId,
        includeHidden = 'false' // Allow explicit override for admin interface
      } = req.query;

      const options: any = {
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      };

      // Show all headlines if explicitly requested with includeHidden=true OR if user is admin
      const showAllHeadlines = includeHidden === 'true' || (req.user && req.user.claims && req.user.claims.isAdmin);
      
      if (!showAllHeadlines) {
        options.visible = true; // Only show visible headlines to public
      }

      if (department) options.department = department;
      if (featured !== undefined) options.featured = featured === 'true';
      if (userId) options.userId = userId as string;

      const headlines = await storage.getHeadlines(options);
      res.json(headlines);
    } catch (error) {
      console.error("Error fetching headlines:", error);
      res.status(500).json({ message: "Failed to fetch headlines" });
    }
  });

  // GET /api/headlines/:id - Authenticated route to fetch single headline
  app.get('/api/headlines/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const headline = await storage.getHeadline(id);
      
      if (!headline) {
        return res.status(404).json({ message: "Headline not found" });
      }
      
      if (!headline.visible) {
        return res.status(404).json({ message: "Headline not found" });
      }

      res.json(headline);
    } catch (error) {
      console.error("Error fetching headline:", error);
      res.status(500).json({ message: "Failed to fetch headline" });
    }
  });

  // POST /api/headlines - Admin only route to create headline
  app.post('/api/headlines', requireAdminWithCSRF, async (req, res) => {
    try {
      const result = insertHeadlineSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid request data",
          errors: result.error.errors 
        });
      }

      const { mediaIds, ...headlineData } = result.data;
      const headline = await storage.createHeadline(headlineData, mediaIds);
      res.status(201).json(headline);
    } catch (error) {
      console.error("Error creating headline:", error);
      res.status(500).json({ message: "Failed to create headline" });
    }
  });

  // PATCH /api/headlines/:id - Admin only route to update headline
  app.patch('/api/headlines/:id', requireAdminWithCSRF, async (req, res) => {
    try {
      const { id } = req.params;
      const { mediaIds, ...updates } = req.body;


      // Update the headline data first
      const headline = await storage.updateHeadline(id, updates);
      if (!headline) {
        return res.status(404).json({ message: "Headline not found" });
      }

      // If mediaIds are provided, update the media associations
      if (mediaIds && Array.isArray(mediaIds)) {
        // First, get existing media associations
        const existingHeadline = await storage.getHeadline(id);
        const existingMediaIds = existingHeadline?.media?.map(m => m.id) || [];
        
        // Remove old media associations that aren't in the new list
        for (const existingMediaId of existingMediaIds) {
          if (!mediaIds.includes(existingMediaId)) {
            await storage.removeMediaFromHeadline(id, existingMediaId);
          }
        }
        
        // Add new media associations
        for (let i = 0; i < mediaIds.length; i++) {
          const mediaId = mediaIds[i];
          if (!existingMediaIds.includes(mediaId)) {
            await storage.addMediaToHeadline(id, mediaId, i);
          }
        }
      }

      // Return the updated headline with media
      const updatedHeadline = await storage.getHeadline(id);
      res.json(updatedHeadline);
    } catch (error) {
      console.error("Error updating headline:", error);
      res.status(500).json({ message: "Failed to update headline" });
    }
  });

  // DELETE /api/headlines/:id - Admin only route to delete headline
  app.delete('/api/headlines/:id', requireAdminWithCSRF, async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteHeadline(id);
      
      if (!success) {
        return res.status(404).json({ message: "Headline not found" });
      }

      res.status(204).send();
    } catch (error) {
      console.error("Error deleting headline:", error);
      res.status(500).json({ message: "Failed to delete headline" });
    }
  });

  // LIKE ROUTES
  app.post('/api/headlines/:id/like', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      
      const success = await storage.likeHeadline(userId, id);
      if (!success) {
        return res.status(400).json({ message: "Failed to like headline" });
      }

      res.json({ message: "Headline liked successfully" });
    } catch (error) {
      console.error("Error liking headline:", error);
      res.status(500).json({ message: "Failed to like headline" });
    }
  });

  app.delete('/api/headlines/:id/like', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      
      const success = await storage.unlikeHeadline(userId, id);
      if (!success) {
        return res.status(400).json({ message: "Failed to unlike headline" });
      }

      res.json({ message: "Headline unliked successfully" });
    } catch (error) {
      console.error("Error unliking headline:", error);
      res.status(500).json({ message: "Failed to unlike headline" });
    }
  });

  // VIEW TRACKING ROUTE
  app.post('/api/headlines/:id/view', async (req, res) => {
    try {
      const { id } = req.params;
      
      const updatedViews = await storage.incrementViews(id);
      
      // Broadcast the view count update to all connected WebSocket clients
      const wsManager = getWebSocketManager();
      if (wsManager) {
        wsManager.broadcastViewUpdate(id, updatedViews);
      }
      
      res.json({ 
        message: "View count updated successfully", 
        views: updatedViews 
      });
    } catch (error) {
      console.error("Error tracking view:", error);
      if (error.message === "Headline not found") {
        return res.status(404).json({ message: "Headline not found" });
      }
      res.status(500).json({ message: "Failed to track view" });
    }
  });

  // COMMENT ROUTES
  // GET /api/headlines/:id/comments - Authenticated route to fetch comments
  app.get('/api/headlines/:id/comments', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const {
        limit = 50,
        offset = 0
      } = req.query;

      const options = {
        visible: true, // Only show visible comments to public
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      };

      const comments = await storage.getHeadlineComments(id, options);
      res.json(comments);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ message: "Failed to fetch comments" });
    }
  });

  // POST /api/headlines/:id/comments - Authenticated route to create comment
  app.post('/api/headlines/:id/comments', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      // Create the comment data with userName from user profile
      const commentData = {
        headlineId: id,
        userName: user.firstName && user.lastName 
          ? `${user.firstName} ${user.lastName}` 
          : user.email?.split('@')[0] || 'Anonymous',
        content: req.body.content,
        visible: true
      };

      const result = insertHeadlineCommentSchema.safeParse(commentData);
      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid comment data",
          errors: result.error.errors 
        });
      }

      const comment = await storage.createHeadlineComment(userId, result.data);
      res.status(201).json(comment);
    } catch (error) {
      console.error("Error creating comment:", error);
      res.status(500).json({ message: "Failed to create comment" });
    }
  });

  // PATCH /api/comments/:id - Authenticated route to update comment
  app.patch('/api/comments/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const isAdminUser = user?.isAdmin || false;

      const updates = req.body;

      const comment = await storage.updateHeadlineComment(id, updates, userId, isAdminUser);
      if (!comment) {
        return res.status(404).json({ message: "Comment not found or access denied" });
      }

      res.json(comment);
    } catch (error) {
      console.error("Error updating comment:", error);
      res.status(500).json({ message: "Failed to update comment" });
    }
  });

  // DELETE /api/comments/:id - Authenticated route to delete comment
  app.delete('/api/comments/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const isAdminUser = user?.isAdmin || false;

      const success = await storage.deleteHeadlineComment(id, userId, isAdminUser);
      if (!success) {
        return res.status(404).json({ message: "Comment not found or access denied" });
      }

      res.status(204).send();
    } catch (error) {
      console.error("Error deleting comment:", error);
      res.status(500).json({ message: "Failed to delete comment" });
    }
  });

  // GALLERY ROUTES
  // GET /api/gallery - Authenticated route to fetch gallery collections
  app.get('/api/gallery', isAuthenticated, async (req, res) => {
    try {
      const {
        featured,
        limit = 50,
        offset = 0
      } = req.query;

      const options: any = {
        visible: true, // Only show visible galleries to public
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      };

      if (featured !== undefined) options.featured = featured === 'true';

      const galleries = await storage.getGalleryCollections(options);
      res.json(galleries);
    } catch (error) {
      console.error("Error fetching galleries:", error);
      res.status(500).json({ message: "Failed to fetch galleries" });
    }
  });

  // GET /api/gallery/:id - Authenticated route to fetch single gallery
  app.get('/api/gallery/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const gallery = await storage.getGalleryCollection(id);
      
      if (!gallery) {
        return res.status(404).json({ message: "Gallery not found" });
      }
      
      if (!gallery.visible) {
        return res.status(404).json({ message: "Gallery not found" });
      }

      res.json(gallery);
    } catch (error) {
      console.error("Error fetching gallery:", error);
      res.status(500).json({ message: "Failed to fetch gallery" });
    }
  });

  // POST /api/gallery - Admin only route to create gallery
  app.post('/api/gallery', requireAdminWithCSRF, async (req, res) => {
    try {
      const result = insertGalleryCollectionSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid request data",
          errors: result.error.errors 
        });
      }

      const { mediaIds, ...galleryData } = req.body;
      const gallery = await storage.createGalleryCollection(result.data, mediaIds);
      res.status(201).json(gallery);
    } catch (error) {
      console.error("Error creating gallery:", error);
      res.status(500).json({ message: "Failed to create gallery" });
    }
  });

  // POST /api/gallery/bulk-create - Admin only route to create gallery with media assets
  app.post('/api/gallery/bulk-create', requireAdminWithCSRF, async (req, res) => {
    try {
      const { mediaAssets, ...galleryData } = req.body;
      
      // Validate gallery data
      const galleryResult = insertGalleryCollectionSchema.safeParse(galleryData);
      if (!galleryResult.success) {
        return res.status(400).json({ 
          message: "Invalid gallery data",
          errors: galleryResult.error.errors 
        });
      }

      // Validate media assets if provided
      if (!mediaAssets || !Array.isArray(mediaAssets) || mediaAssets.length === 0) {
        return res.status(400).json({ 
          message: "At least one media asset is required for gallery creation" 
        });
      }

      // First create all media assets (they should already be uploaded to storage)
      const createdMediaIds: string[] = [];
      for (const mediaAsset of mediaAssets) {
        const mediaResult = insertMediaAssetSchema.safeParse(mediaAsset);
        if (!mediaResult.success) {
          return res.status(400).json({ 
            message: "Invalid media asset data",
            errors: mediaResult.error.errors 
          });
        }
        
        // Create the media asset record since it's already uploaded to object storage
        const createdMedia = await storage.createMediaAsset(mediaResult.data);
        createdMediaIds.push(createdMedia.id);
      }

      // Then create the gallery collection with all media assets
      const gallery = await storage.createGalleryCollection(galleryResult.data, createdMediaIds);
      res.status(201).json(gallery);
    } catch (error) {
      console.error("Error creating gallery with media:", error);
      res.status(500).json({ message: "Failed to create gallery with media" });
    }
  });

  // PATCH /api/gallery/:id - Admin only route to update gallery
  app.patch('/api/gallery/:id', requireAdminWithCSRF, async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;

      const gallery = await storage.updateGalleryCollection(id, updates);
      if (!gallery) {
        return res.status(404).json({ message: "Gallery not found" });
      }

      res.json(gallery);
    } catch (error) {
      console.error("Error updating gallery:", error);
      res.status(500).json({ message: "Failed to update gallery" });
    }
  });

  // DELETE /api/gallery/:id - Admin only route to delete gallery
  app.delete('/api/gallery/:id', requireAdminWithCSRF, async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteGalleryCollection(id);
      
      if (!success) {
        return res.status(404).json({ message: "Gallery not found" });
      }

      res.status(204).send();
    } catch (error) {
      console.error("Error deleting gallery:", error);
      res.status(500).json({ message: "Failed to delete gallery" });
    }
  });

  // METRICS ROUTES
  // GET /api/metrics - Authenticated route to fetch sales metrics (includes transformed sales sections)
  app.get('/api/metrics', isAuthenticated, async (req: any, res: any) => {
    try {
      const {
        category,
        period,
        limit = 50,
        offset = 0,
        includeSections = 'true' // Include sales sections as metrics by default
      } = req.query;

      const options: any = {
        visible: true, // Only show visible metrics to public
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      };

      if (category) options.category = category;
      if (period) options.period = period;

      // Get regular metrics
      const metrics = await storage.getSalesMetrics(options);
      
      // If includeSections is true, also fetch and transform sales sections
      if (includeSections === 'true') {
        // Fetch sales sections for both 2025 and 2026
        const years = [2025, 2026];
        const allSalesSections = [];
        
        for (const year of years) {
          const yearSections = await storage.getSalesSections({
            visible: true,
            year: year,
            limit: 20
          });
          allSalesSections.push(...yearSections);
        }
        
        const salesSections = allSalesSections;

        // Transform sales sections into metrics format
        const goalMetrics = salesSections.map((section: any) => {
          const progress = section.goal > 0 ? (section.actual / section.goal) * 100 : 0;
          const trend = progress > 100 ? 'up' : progress > 80 ? 'neutral' : 'down';
          const trendValue = Math.abs(progress - 100);

          return {
            id: `goal_${section.id}`,
            title: `${section.label} ${section.year}${section.market ? ` (${section.market.toUpperCase()})` : ''}`,
            value: section.actual,
            target: section.goal,
            format: 'number',
            trend,
            trendValue,
            description: `${section.category === 'service' ? 'Service' : 'Venue'} performance vs ${section.year} goal`,
            category: section.category === 'service' ? 'bookings' : 'revenue',
            period: 'year',
            year: section.year, // Add the year field to the metric
            visible: section.visible,
            orderIndex: section.orderIndex || 0,
            createdAt: section.createdAt,
            updatedAt: section.updatedAt
          };
        });

        // Combine and sort: prioritize goal metrics first, then regular metrics
        const allMetrics = [...goalMetrics, ...metrics].sort((a, b) => {
          // Goals first, then by order index, then by title
          if (a.id.startsWith('goal_') && !b.id.startsWith('goal_')) return -1;
          if (!a.id.startsWith('goal_') && b.id.startsWith('goal_')) return 1;
          if (a.orderIndex !== b.orderIndex) return (a.orderIndex || 0) - (b.orderIndex || 0);
          return a.title.localeCompare(b.title);
        });
        
        // Apply limit after combining
        const finalLimit = parseInt(limit as string);
        const finalOffset = parseInt(offset as string);
        const paginatedMetrics = allMetrics.slice(finalOffset, finalOffset + finalLimit);
        
        res.json(paginatedMetrics);
      } else {
        res.json(metrics);
      }
    } catch (error) {
      console.error("Error fetching metrics:", error);
      res.status(500).json({ message: "Failed to fetch metrics" });
    }
  });

  // GET /api/metrics/:id - Authenticated route to fetch single metric
  app.get('/api/metrics/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const metric = await storage.getSalesMetric(id);
      
      if (!metric) {
        return res.status(404).json({ message: "Metric not found" });
      }
      
      if (!metric.visible) {
        return res.status(404).json({ message: "Metric not found" });
      }

      res.json(metric);
    } catch (error) {
      console.error("Error fetching metric:", error);
      res.status(500).json({ message: "Failed to fetch metric" });
    }
  });

  // POST /api/metrics - Admin only route to create metric
  app.post('/api/metrics', requireAdminWithCSRF, async (req, res) => {
    try {
      const result = insertSalesMetricSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid request data",
          errors: result.error.errors 
        });
      }

      const metric = await storage.createSalesMetric(result.data);
      res.status(201).json(metric);
    } catch (error) {
      console.error("Error creating metric:", error);
      res.status(500).json({ message: "Failed to create metric" });
    }
  });

  // PATCH /api/metrics/:id - Admin only route to update metric
  app.patch('/api/metrics/:id', requireAdminWithCSRF, async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;

      const metric = await storage.updateSalesMetric(id, updates);
      if (!metric) {
        return res.status(404).json({ message: "Metric not found" });
      }

      res.json(metric);
    } catch (error) {
      console.error("Error updating metric:", error);
      res.status(500).json({ message: "Failed to update metric" });
    }
  });

  // DELETE /api/metrics/:id - Admin only route to delete metric
  app.delete('/api/metrics/:id', requireAdminWithCSRF, async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteSalesMetric(id);
      
      if (!success) {
        return res.status(404).json({ message: "Metric not found" });
      }

      res.status(204).send();
    } catch (error) {
      console.error("Error deleting metric:", error);
      res.status(500).json({ message: "Failed to delete metric" });
    }
  });

  // SALES SECTIONS ROUTES (Services and Venues)
  // GET /api/sales-sections - Authenticated route to fetch sales sections (admin sees all)
  app.get('/api/sales-sections', isAuthenticated, async (req, res) => {
    try {
      const {
        category,
        year,
        market,
        includeHidden,
        limit = 50,
        offset = 0
      } = req.query;

      // Check if user is admin
      const isUserAdmin = req.isAuthenticated && req.isAuthenticated() && req.user?.claims?.isAdmin;
      
      const options: any = {
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      };

      // Only show visible sections unless admin or explicitly requesting hidden
      if (!isUserAdmin && includeHidden !== 'true') {
        options.visible = true;
      }

      if (category) options.category = category;
      if (year) options.year = parseInt(year as string);
      if (market) options.market = market;

      const sections = await storage.getSalesSections(options);
      res.json(sections);
    } catch (error) {
      console.error("Error fetching sales sections:", error);
      res.status(500).json({ message: "Failed to fetch sales sections" });
    }
  });

  // GET /api/sales-sections/:id - Authenticated route to fetch single sales section
  app.get('/api/sales-sections/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const section = await storage.getSalesSection(id);
      
      if (!section) {
        return res.status(404).json({ message: "Sales section not found" });
      }
      
      if (!section.visible) {
        return res.status(404).json({ message: "Sales section not found" });
      }

      res.json(section);
    } catch (error) {
      console.error("Error fetching sales section:", error);
      res.status(500).json({ message: "Failed to fetch sales section" });
    }
  });

  // POST /api/sales-sections - Admin only route to create sales section
  app.post('/api/sales-sections', requireAdminWithCSRF, async (req, res) => {
    try {
      const result = insertSalesSectionSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid request data",
          errors: result.error.errors 
        });
      }

      const section = await storage.createSalesSection(result.data);
      res.status(201).json(section);
    } catch (error) {
      console.error("Error creating sales section:", error);
      res.status(500).json({ message: "Failed to create sales section" });
    }
  });

  // PATCH /api/sales-sections/:id - Admin only route to update sales section
  app.patch('/api/sales-sections/:id', requireAdminWithCSRF, async (req, res) => {
    try {
      const { id } = req.params;
      const result = insertSalesSectionSchema.partial().safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid request data",
          errors: result.error.errors 
        });
      }

      const section = await storage.updateSalesSection(id, result.data);
      
      if (!section) {
        return res.status(404).json({ message: "Sales section not found" });
      }

      res.json(section);
    } catch (error) {
      console.error("Error updating sales section:", error);
      res.status(500).json({ message: "Failed to update sales section" });
    }
  });

  // DELETE /api/sales-sections/:id - Admin only route to delete sales section
  app.delete('/api/sales-sections/:id', requireAdminWithCSRF, async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteSalesSection(id);
      
      if (!success) {
        return res.status(404).json({ message: "Sales section not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting sales section:", error);
      res.status(500).json({ message: "Failed to delete sales section" });
    }
  });

  // REVIEWS ROUTES
  // GET /api/reviews - Authenticated route to fetch reviews
  app.get('/api/reviews', isAuthenticated, async (req, res) => {
    try {
      const {
        featured,
        artistDivision,
        rating,
        limit = 50,
        offset = 0
      } = req.query;

      const options: any = {
        visible: true, // Only show visible reviews to public
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      };

      if (featured !== undefined) options.featured = featured === 'true';
      if (artistDivision) options.artistDivision = artistDivision;
      if (rating) options.rating = parseInt(rating as string);

      const reviews = await storage.getReviews(options);
      res.json(reviews);
    } catch (error) {
      console.error("Error fetching reviews:", error);
      res.status(500).json({ message: "Failed to fetch reviews" });
    }
  });

  // GET /api/reviews/:id - Authenticated route to fetch single review
  app.get('/api/reviews/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const review = await storage.getReview(id);
      
      if (!review) {
        return res.status(404).json({ message: "Review not found" });
      }
      
      if (!review.visible) {
        return res.status(404).json({ message: "Review not found" });
      }

      res.json(review);
    } catch (error) {
      console.error("Error fetching review:", error);
      res.status(500).json({ message: "Failed to fetch review" });
    }
  });

  // POST /api/reviews - Admin only route to create review
  app.post('/api/reviews', requireAdminWithCSRF, async (req, res) => {
    try {
      const result = insertReviewSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid request data",
          errors: result.error.errors 
        });
      }

      // Ensure eventType is always set to "Wedding" since all reviews are weddings
      const reviewData = { 
        ...result.data, 
        eventType: result.data.eventType || "Wedding" 
      };
      
      const review = await storage.createReview(reviewData);
      res.status(201).json(review);
    } catch (error) {
      console.error("Error creating review:", error);
      res.status(500).json({ message: "Failed to create review" });
    }
  });

  // PATCH /api/reviews/:id - Admin only route to update review
  app.patch('/api/reviews/:id', requireAdminWithCSRF, async (req, res) => {
    try {
      const { id } = req.params;
      
      // Validate updates using the same schema (make it partial)
      const updateSchema = insertReviewSchema.partial();
      const result = updateSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid request data",
          errors: result.error.errors 
        });
      }

      const review = await storage.updateReview(id, result.data);
      if (!review) {
        return res.status(404).json({ message: "Review not found" });
      }

      res.json(review);
    } catch (error) {
      console.error("Error updating review:", error);
      res.status(500).json({ message: "Failed to update review" });
    }
  });

  // DELETE /api/reviews/:id - Admin only route to delete review
  app.delete('/api/reviews/:id', requireAdminWithCSRF, async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteReview(id);
      
      if (!success) {
        return res.status(404).json({ message: "Review not found" });
      }

      res.status(204).send();
    } catch (error) {
      console.error("Error deleting review:", error);
      res.status(500).json({ message: "Failed to delete review" });
    }
  });

  // MEDIA ROUTES
  // GET /api/media - Authenticated route to fetch media assets
  app.get('/api/media', isAuthenticated, async (req, res) => {
    try {
      const {
        type,
        limit = 50,
        offset = 0
      } = req.query;

      const options: any = {
        visible: true, // Only show visible media to public
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      };

      if (type && (type === 'image' || type === 'video')) {
        options.type = type;
      }

      const media = await storage.getMediaAssets(options);
      res.json(media);
    } catch (error) {
      console.error("Error fetching media:", error);
      res.status(500).json({ message: "Failed to fetch media" });
    }
  });

  // GET /api/media/:id - Authenticated route to fetch single media asset
  app.get('/api/media/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const media = await storage.getMediaAsset(id);
      
      if (!media) {
        return res.status(404).json({ message: "Media not found" });
      }
      
      if (!media.visible) {
        return res.status(404).json({ message: "Media not found" });
      }

      res.json(media);
    } catch (error) {
      console.error("Error fetching media:", error);
      res.status(500).json({ message: "Failed to fetch media" });
    }
  });

  // POST /api/media - Admin only route to create media asset
  app.post('/api/media', requireAdminWithCSRF, async (req, res) => {
    try {
      const result = insertMediaAssetSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid request data",
          errors: result.error.errors 
        });
      }

      const media = await storage.createMediaAsset(result.data);
      res.status(201).json(media);
    } catch (error) {
      console.error("Error creating media:", error);
      res.status(500).json({ message: "Failed to create media" });
    }
  });

  // PATCH /api/media/:id - Admin only route to update media asset
  app.patch('/api/media/:id', requireAdminWithCSRF, async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;

      const media = await storage.updateMediaAsset(id, updates);
      if (!media) {
        return res.status(404).json({ message: "Media not found" });
      }

      res.json(media);
    } catch (error) {
      console.error("Error updating media:", error);
      res.status(500).json({ message: "Failed to update media" });
    }
  });

  // DELETE /api/media/:id - Admin only route to delete media asset
  app.delete('/api/media/:id', requireAdminWithCSRF, async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteMediaAsset(id);
      
      if (!success) {
        return res.status(404).json({ message: "Media not found" });
      }

      res.status(204).send();
    } catch (error) {
      console.error("Error deleting media:", error);
      res.status(500).json({ message: "Failed to delete media" });
    }
  });

  // MEDIA RELATIONSHIP ROUTES
  // POST /api/headlines/:id/media - Admin only route to add media to headline
  app.post('/api/headlines/:id/media', requireAdminWithCSRF, async (req, res) => {
    try {
      const { id } = req.params;
      const { mediaId, orderIndex } = req.body;

      if (!mediaId) {
        return res.status(400).json({ message: "mediaId is required" });
      }

      const success = await storage.addMediaToHeadline(id, mediaId, orderIndex);
      if (!success) {
        return res.status(400).json({ message: "Failed to add media to headline" });
      }

      res.json({ message: "Media added to headline successfully" });
    } catch (error) {
      console.error("Error adding media to headline:", error);
      res.status(500).json({ message: "Failed to add media to headline" });
    }
  });

  // DELETE /api/headlines/:id/media/:mediaId - Admin only route to remove media from headline
  app.delete('/api/headlines/:id/media/:mediaId', requireAdminWithCSRF, async (req, res) => {
    try {
      const { id, mediaId } = req.params;

      const success = await storage.removeMediaFromHeadline(id, mediaId);
      if (!success) {
        return res.status(404).json({ message: "Media relationship not found" });
      }

      res.status(204).send();
    } catch (error) {
      console.error("Error removing media from headline:", error);
      res.status(500).json({ message: "Failed to remove media from headline" });
    }
  });

  // POST /api/gallery/:id/media - Admin only route to add media to gallery
  app.post('/api/gallery/:id/media', requireAdminWithCSRF, async (req, res) => {
    try {
      const { id } = req.params;
      const { mediaId, orderIndex } = req.body;

      if (!mediaId) {
        return res.status(400).json({ message: "mediaId is required" });
      }

      const success = await storage.addMediaToGallery(id, mediaId, orderIndex);
      if (!success) {
        return res.status(400).json({ message: "Failed to add media to gallery" });
      }

      res.json({ message: "Media added to gallery successfully" });
    } catch (error) {
      console.error("Error adding media to gallery:", error);
      res.status(500).json({ message: "Failed to add media to gallery" });
    }
  });

  // DELETE /api/gallery/:id/media/:mediaId - Admin only route to remove media from gallery
  app.delete('/api/gallery/:id/media/:mediaId', requireAdminWithCSRF, async (req, res) => {
    try {
      const { id, mediaId } = req.params;

      const success = await storage.removeMediaFromGallery(id, mediaId);
      if (!success) {
        return res.status(404).json({ message: "Media relationship not found" });
      }

      res.status(204).send();
    } catch (error) {
      console.error("Error removing media from gallery:", error);
      res.status(500).json({ message: "Failed to remove media from gallery" });
    }
  });

  // PUBLIC OBJECT SERVING ROUTE
  // Simple image serving for development - serves placeholder images
  app.get("/public-objects/:filePath(*)", async (req, res) => {
    const filePath = req.params.filePath;
    
    try {
      // Set cache headers for public assets
      res.set({
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
        'Access-Control-Allow-Headers': 'Origin, X-Requested-With, Content-Type, Accept'
      });

      // For image files, return a branded placeholder SVG using Bellagala colors
      if (filePath.match(/\.(jpg|jpeg|png|webp|gif)$/i)) {
        const svgPlaceholder = `
          <svg width="400" height="300" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:#F4E9E9;stop-opacity:1" />
                <stop offset="100%" style="stop-color:#F5C4BF;stop-opacity:1" />
              </linearGradient>
            </defs>
            <rect width="400" height="300" fill="url(#bgGradient)"/>
            <g transform="translate(200,150)">
              <circle cx="-40" cy="-20" r="20" fill="#DD7D78"/>
              <rect x="-60" y="-10" width="40" height="30" rx="5" fill="#DD7D78"/>
              <polygon points="-45,-5 -35,-5 -40,-15" fill="#26464F"/>
              <text x="0" y="40" font-family="Arial, sans-serif" font-size="16" fill="#26464F" text-anchor="middle">Bellagala Image</text>
            </g>
          </svg>
        `;
        
        res.setHeader('Content-Type', 'image/svg+xml');
        return res.send(svgPlaceholder);
      }

      // For other files, return 404 to trigger fallbacks
      return res.status(404).json({ error: "File not found - fallback to camera icons" });
    } catch (error) {
      console.error("Error serving public object:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  // UPLOAD ROUTES
  // POST /api/upload/sign - Generate upload info (bypassing GCS signed URLs)
  app.post('/api/upload/sign', requireAdminWithCSRF, async (req, res) => {
    try {
      const result = uploadSignRequestSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid request data",
          errors: result.error.errors 
        });
      }

      const { filename, contentType, isPublic } = result.data;
      
      // Generate a unique filename to avoid conflicts
      const uniqueFilename = `${Date.now()}-${Math.random().toString(36).substring(2)}-${filename}`;
      
      // Generate correct public URL that will be accessible after upload
      const publicUrl = `/uploads/${uniqueFilename}`;
      
      res.json({
        signedUrl: `/api/upload/direct?filename=${encodeURIComponent(uniqueFilename)}`, // Our direct upload endpoint with filename
        publicUrl: publicUrl,
        filename: uniqueFilename,
        uploadPath: `uploads/${uniqueFilename}`,
        uploadMethod: 'direct' // Signal to frontend to use direct upload
      });
    } catch (error) {
      console.error("Error generating upload info:", error);
      res.status(500).json({ message: "Failed to generate upload info" });
    }
  });

  // PUT /api/upload/direct - Direct file upload endpoint for raw file data
  app.put('/api/upload/direct', isAdmin, express.raw({ type: '*/*', limit: '50mb' }), async (req, res) => {
    try {
      if (!req.body) {
        return res.status(400).json({ message: "No file data received" });
      }

      // Get the unique filename from query params (generated by the sign endpoint)
      const uniqueFilename = req.query.filename as string;
      if (!uniqueFilename) {
        return res.status(400).json({ message: "Filename is required" });
      }
      
      // Ensure uploads directory exists
      const uploadsDir = path.join(process.cwd(), 'server', 'public', 'uploads');
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
      
      // Write file to disk
      const filePath = path.join(uploadsDir, uniqueFilename);
      fs.writeFileSync(filePath, req.body);
      
      // Generate correct public URL that can actually be served
      const publicUrl = `/uploads/${uniqueFilename}`;
      
      console.log(`File uploaded successfully via PUT: ${uniqueFilename} -> ${filePath}`);
      
      res.json({
        success: true,
        publicUrl: publicUrl,
        filename: uniqueFilename,
        message: "File uploaded successfully"
      });
    } catch (error) {
      console.error("Error in PUT upload:", error);
      res.status(500).json({ message: "Failed to process upload" });
    }
  });

  // POST /api/upload/direct - Direct file upload endpoint (bypassing GCS signed URLs)
  app.post('/api/upload/direct', requireAdminWithCSRF, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      // FIXED: Actually save the file to disk instead of mocking
      const filename = req.file.originalname;
      const uniqueFilename = `${Date.now()}-${Math.random().toString(36).substring(2)}-${filename}`;
      
      // Ensure uploads directory exists
      const uploadsDir = path.join(process.cwd(), 'server', 'public', 'uploads');
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
      
      // Write file to disk
      const filePath = path.join(uploadsDir, uniqueFilename);
      fs.writeFileSync(filePath, req.file.buffer);
      
      // Generate correct public URL that can actually be served
      const publicUrl = `/uploads/${uniqueFilename}`;
      
      console.log(`File uploaded successfully: ${filename} -> ${filePath}`);
      
      res.json({
        success: true,
        publicUrl: publicUrl,
        filename: uniqueFilename,
        message: "File uploaded successfully"
      });
    } catch (error) {
      console.error("Error in direct upload:", error);
      res.status(500).json({ message: "Failed to process upload" });
    }
  });

  // POST /api/upload/complete - Complete upload and create media asset record
  app.post('/api/upload/complete', requireAdminWithCSRF, async (req, res) => {
    try {
      const result = uploadCompleteRequestSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid request data",
          errors: result.error.errors 
        });
      }

      const { filename, publicUrl, contentType, fileSize, alt, caption, aspectRatio, photographer, location } = result.data;

      // Determine media type from content type
      const mediaType = contentType?.startsWith('video/') ? 'video' : 'image';
      
      // Create media asset record
      const mediaAsset = await storage.createMediaAsset({
        type: mediaType,
        url: publicUrl,
        alt: alt,
        caption: caption || '',
        aspectRatio: aspectRatio,
        fileSize: fileSize || null,
        duration: mediaType === 'video' ? 0 : null, // Will be updated later if provided
        photographer: photographer || null,
        location: location || null,
        visible: true,
        orderIndex: 0
      });

      res.status(201).json(mediaAsset);
    } catch (error) {
      console.error("Error completing upload:", error);
      res.status(500).json({ message: "Failed to complete upload" });
    }
  });

  // POST /api/upload/vimeo - Handle Vimeo URL and create video media asset
  app.post('/api/upload/vimeo', requireAdminWithCSRF, async (req, res) => {
    try {
      const result = vimeoUploadRequestSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid request data",
          errors: result.error.errors 
        });
      }

      const { vimeoUrl, alt, caption } = result.data;

      // Parse Vimeo URL to extract video ID (already validated by Zod schema)
      const vimeoRegex = /(?:vimeo\.com\/(?:.*#|.*(videos|video)\/)?([0-9]+))(?:\?(.*))?/;
      const match = vimeoUrl.match(vimeoRegex);
      const videoId = match![2]; // Safe because Zod already validated this
      
      const thumbnailUrl = `https://vumbnail.com/${videoId}.jpg`; // Vimeo thumbnail service
      
      // Create video media asset record
      const mediaAsset = await storage.createMediaAsset({
        type: 'video',
        url: vimeoUrl,
        thumbnail: thumbnailUrl,
        alt: alt || `Video ${videoId}`,
        caption: caption || '',
        aspectRatio: 'wide',
        fileSize: null,
        duration: null, // Could be fetched from Vimeo API in production
        photographer: null,
        location: null,
        visible: true,
        orderIndex: 0
      });

      res.status(201).json(mediaAsset);
    } catch (error) {
      console.error("Error processing Vimeo URL:", error);
      res.status(500).json({ message: "Failed to process Vimeo URL" });
    }
  });

  // USER MANAGEMENT ROUTES
  
  // GET /api/users - Admin only route to list users with filtering
  app.get('/api/users', requireAdmin, async (req: any, res) => {
    try {
      const {
        q,
        role,
        status,
        limit = 20,
        offset = 0
      } = req.query;

      const query = {
        q: q as string,
        role: role as any,
        status: status as any,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string)
      };

      const users = await storage.listUsers(query);
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // PATCH /api/users/:id/role - Admin only route to update user role
  app.patch('/api/users/:id/role', requireAdminWithCSRF, async (req: any, res) => {
    try {
      const { id } = req.params;
      const actorId = req.user.claims.sub;
      
      const result = roleUpdateSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid request data",
          errors: result.error.errors 
        });
      }

      const user = await storage.updateUserRole(id, result.data, actorId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json(user);
    } catch (error) {
      console.error("Error updating user role:", error);
      res.status(500).json({ message: "Failed to update user role" });
    }
  });

  // PATCH /api/users/:id/status - Admin only route to update user status
  app.patch('/api/users/:id/status', requireAdminWithCSRF, async (req: any, res) => {
    try {
      const { id } = req.params;
      const actorId = req.user.claims.sub;
      
      const result = statusUpdateSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid request data",
          errors: result.error.errors 
        });
      }

      const user = await storage.updateUserStatus(id, result.data, actorId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json(user);
    } catch (error) {
      console.error("Error updating user status:", error);
      res.status(500).json({ message: "Failed to update user status" });
    }
  });

  // INVITE MANAGEMENT ROUTES
  
  // POST /api/invites - Admin only route to create user invitation
  app.post('/api/invites', requireAdminWithCSRF, async (req: any, res) => {
    try {
      const inviterId = req.user.claims.sub;
      
      // Create a minimal schema for frontend request validation (only email and role)
      const inviteRequestSchema = z.object({
        email: z.string().email("Invalid email address"),
        role: z.enum(["admin", "editor", "viewer"], { message: "Invalid role" })
      });
      
      const result = inviteRequestSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ 
          message: "Invalid request data",
          errors: result.error.errors 
        });
      }

      const invite = await storage.createInvite(result.data, inviterId);
      res.status(201).json(invite);
    } catch (error) {
      console.error("Error creating invite:", error);
      res.status(500).json({ message: "Failed to create invite" });
    }
  });

  // GET /api/invites - Admin only route to list pending invitations
  app.get('/api/invites', requireAdmin, async (req: any, res) => {
    try {
      const {
        status,
        limit = 20,
        offset = 0
      } = req.query;

      const query = {
        status: status as any,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string)
      };

      const invites = await storage.listInvites(query);
      res.json(invites);
    } catch (error) {
      console.error("Error fetching invites:", error);
      res.status(500).json({ message: "Failed to fetch invites" });
    }
  });

  // GET /api/invites/token/:token - Public route to get invite details by token
  app.get('/api/invites/token/:token', async (req, res) => {
    try {
      const { token } = req.params;
      
      const invite = await storage.getInviteByToken(token);
      if (!invite) {
        return res.status(404).json({ message: "Invite not found or expired" });
      }

      // Return invite details without sensitive information
      const { id, email, role, expiresAt, createdAt } = invite;
      res.json({ id, email, role, expiresAt, createdAt });
    } catch (error) {
      console.error("Error fetching invite:", error);
      res.status(500).json({ message: "Failed to fetch invite" });
    }
  });

  // POST /api/invites/:token/accept - Authenticated route to accept invitation
  app.post('/api/invites/:token/accept', isAuthenticated, async (req: any, res) => {
    try {
      const { token } = req.params;
      const userId = req.user.claims.sub;

      const result = await storage.acceptInvite(token, userId);
      if (!result) {
        return res.status(404).json({ message: "Invite not found or expired" });
      }

      res.json({ 
        message: "Invite accepted successfully",
        user: result.user 
      });
    } catch (error) {
      console.error("Error accepting invite:", error);
      res.status(500).json({ message: "Failed to accept invite" });
    }
  });

  // DELETE /api/invites/:id - Admin only route to revoke invitation
  app.delete('/api/invites/:id', requireAdminWithCSRF, async (req: any, res) => {
    try {
      const { id } = req.params;
      const actorId = req.user.claims.sub;

      const success = await storage.revokeInvite(id, actorId);
      if (!success) {
        return res.status(404).json({ message: "Invite not found" });
      }

      res.status(204).send();
    } catch (error) {
      console.error("Error revoking invite:", error);
      res.status(500).json({ message: "Failed to revoke invite" });
    }
  });

  // AUDIT LOG ROUTES
  
  // GET /api/audit-logs - Admin only route to list audit logs
  app.get('/api/audit-logs', requireAdmin, async (req: any, res) => {
    try {
      const {
        action,
        entityType,
        limit = 50,
        offset = 0
      } = req.query;

      const query = {
        action: action as string,
        entityType: entityType as string,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string)
      };

      const logs = await storage.listAuditLogs(query);
      res.json(logs);
    } catch (error) {
      console.error("Error fetching audit logs:", error);
      res.status(500).json({ message: "Failed to fetch audit logs" });
    }
  });

  // =============== WEEKLY CONTENT ROUTES =================
  
  // Get current week or create one if none exists
  app.get('/api/weekly/current', isAuthenticated, async (req, res) => {
    try {
      const currentWeek = await storage.getOrCreateCurrentWeek();
      res.json(currentWeek);
    } catch (error) {
      console.error('Error getting current week:', error);
      res.status(500).json({ error: 'Failed to get current week' });
    }
  });
  
  // Get content slots (for contributors to see what they can submit)
  app.get('/api/weekly/slots', isAuthenticated, async (req, res) => {
    try {
      const { type, department } = req.query;
      const slots = await storage.getContentSlots({
        type: type as string,
        department: department as string,
        isActive: true
      });
      res.json(slots);
    } catch (error) {
      console.error('Error getting content slots:', error);
      res.status(500).json({ error: 'Failed to get content slots' });
    }
  });
  
  // Get weekly submissions
  app.get('/api/weekly/submissions', isAuthenticated, async (req, res) => {
    try {
      const { weekId, slotId, status, limit, offset } = req.query;
      const user = req.user!;
      
      // Non-admins can only see their own submissions
      const userId = user.role === 'admin' ? undefined : user.claims.sub;
      
      const submissions = await storage.getWeeklySubmissions({
        weekId: weekId as string,
        slotId: slotId as string,
        userId,
        status: status as string,
        limit: limit ? parseInt(limit as string) : undefined,
        offset: offset ? parseInt(offset as string) : undefined
      });
      
      res.json(submissions);
    } catch (error) {
      console.error('Error getting weekly submissions:', error);
      res.status(500).json({ error: 'Failed to get weekly submissions' });
    }
  });
  
  // Create weekly submission
  app.post('/api/weekly/submissions', isAuthenticated, async (req, res) => {
    try {
      const submissionData = insertWeeklySubmissionSchema.parse({
        ...req.body,
        userId: req.user!.claims.sub,
        status: 'draft'
      });
      
      const submission = await storage.createWeeklySubmission(submissionData);
      res.status(201).json(submission);
    } catch (error) {
      console.error('Error creating weekly submission:', error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Validation failed', details: error.errors });
      } else {
        res.status(500).json({ error: 'Failed to create weekly submission' });
      }
    }
  });
  
  // Update weekly submission
  app.patch('/api/weekly/submissions/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user!;
      
      // Check if user owns the submission or is admin
      const existingSubmission = await storage.getWeeklySubmission(id);
      if (!existingSubmission) {
        return res.status(404).json({ error: 'Submission not found' });
      }
      
      if (existingSubmission.userId !== user.claims.sub && user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized to update this submission' });
      }
      
      const updates = insertWeeklySubmissionSchema.partial().parse(req.body);
      const submission = await storage.updateWeeklySubmission(id, updates);
      
      if (!submission) {
        return res.status(404).json({ error: 'Submission not found' });
      }
      
      res.json(submission);
    } catch (error) {
      console.error('Error updating weekly submission:', error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Validation failed', details: error.errors });
      } else {
        res.status(500).json({ error: 'Failed to update weekly submission' });
      }
    }
  });
  
  // Submit weekly content for approval
  app.post('/api/weekly/submissions/:id/submit', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user!;
      
      const submission = await storage.submitWeeklyContent(id, user.claims.sub);
      if (!submission) {
        return res.status(404).json({ error: 'Submission not found or not owned by user' });
      }
      
      res.json(submission);
    } catch (error) {
      console.error('Error submitting weekly content:', error);
      res.status(500).json({ error: 'Failed to submit weekly content' });
    }
  });
  
  // Weekly Sales Snapshots API Routes
  
  // Get weekly sales snapshots for a specific week
  app.get('/api/weekly/sales-snapshots', requireRole('admin', 'editor'), async (req: any, res) => {
    try {
      const { weekId } = req.query;
      
      if (!weekId) {
        return res.status(400).json({ error: 'weekId is required' });
      }
      
      const snapshots = await storage.getWeeklySalesSnapshots(weekId as string);
      res.json(snapshots);
    } catch (error) {
      console.error('Error getting weekly sales snapshots:', error);
      res.status(500).json({ error: 'Failed to get weekly sales snapshots' });
    }
  });
  
  // Create or update weekly sales snapshot
  app.post('/api/weekly/sales-snapshots', requireRole('admin'), async (req: any, res) => {
    try {
      const snapshotData = insertWeeklySalesSnapshotSchema.parse(req.body);
      const snapshot = await storage.createOrUpdateSalesSnapshot(snapshotData);
      
      res.status(201).json(snapshot);
    } catch (error) {
      console.error('Error creating/updating weekly sales snapshot:', error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Validation failed', details: error.errors });
      } else {
        res.status(500).json({ error: 'Failed to create/update weekly sales snapshot' });
      }
    }
  });
  
  // Get week-over-week sales trend analysis
  app.get('/api/weekly/sales-trends/week-over-week', requireRole('admin', 'editor'), async (req: any, res) => {
    try {
      const { weekId } = req.query;
      
      if (!weekId) {
        return res.status(400).json({ error: 'weekId is required' });
      }
      
      const trends = await storage.getSalesWeekOverWeek(weekId as string);
      res.json(trends);
    } catch (error) {
      console.error('Error getting week-over-week sales trends:', error);
      res.status(500).json({ error: 'Failed to get week-over-week sales trends' });
    }
  });
  
  // Get year-over-year sales trend analysis
  app.get('/api/weekly/sales-trends/year-over-year', requireRole('admin', 'editor'), async (req: any, res) => {
    try {
      const { weekId, weekNumber } = req.query;
      
      if (!weekId || !weekNumber) {
        return res.status(400).json({ error: 'weekId and weekNumber are required' });
      }
      
      const trends = await storage.getSalesYearOverYear(weekId as string, parseInt(weekNumber as string));
      res.json(trends);
    } catch (error) {
      console.error('Error getting year-over-year sales trends:', error);
      res.status(500).json({ error: 'Failed to get year-over-year sales trends' });
    }
  });
  
  const httpServer = createServer(app);

  // Initialize WebSocket manager
  initWebSocketManager(httpServer);

  return httpServer;
}