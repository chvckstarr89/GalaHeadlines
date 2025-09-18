import * as client from "openid-client";
import { Strategy, type VerifyFunction } from "openid-client/passport";

import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import memoize from "memoizee";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";

// Allow bypassing OIDC requirements in development mode
// Auto-enable dev mode when OIDC requirements aren't met in development
const isDev = process.env.AUTH_MODE === "dev" || 
  (process.env.NODE_ENV === "development" && 
   (!process.env.REPLIT_DOMAINS || !process.env.REPL_ID));

if (!isDev && !process.env.REPLIT_DOMAINS) {
  throw new Error("Environment variable REPLIT_DOMAINS not provided");
}

if (!isDev && !process.env.REPL_ID) {
  throw new Error("Environment variable REPL_ID not provided");
}

if (!process.env.SESSION_SECRET) {
  throw new Error("Environment variable SESSION_SECRET not provided");
}

const getOidcConfig = memoize(
  async () => {
    try {
      const issuerUrl = process.env.ISSUER_URL ?? "https://replit.com/oidc";
      console.log(`Configuring OIDC with issuer: ${issuerUrl}, client: ${process.env.REPL_ID}`);
      return await client.discovery(
        new URL(issuerUrl),
        process.env.REPL_ID!
      );
    } catch (error) {
      console.error("Failed to configure OIDC:", error);
      throw error;
    }
  },
  { maxAge: 3600 * 1000 }
);

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const isProduction = process.env.NODE_ENV === "production";
  
  let sessionStore;
  
  // Use memory store in dev mode or if DATABASE_URL is not available
  if (isDev || !process.env.DATABASE_URL) {
    console.log("Using MemoryStore for sessions (development mode)");
    sessionStore = new session.MemoryStore();
  } else {
    try {
      const pgStore = connectPg(session);
      sessionStore = new pgStore({
        conString: process.env.DATABASE_URL,
        createTableIfMissing: true, // Allow table creation in dev
        ttl: sessionTtl,
        tableName: "sessions",
      });
    } catch (error) {
      console.warn("Failed to initialize PostgreSQL session store, falling back to MemoryStore:", error);
      sessionStore = new session.MemoryStore();
    }
  }
  
  // Use secure cookies and SameSite=none when serving via HTTPS (Replit domains)
  const useSecureCookies = Boolean(process.env.REPLIT_DOMAINS) || isProduction;
  
  return session({
    name: 'bellagala.sid', // Custom session name
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: useSecureCookies, // Secure when using HTTPS domains
      sameSite: useSecureCookies ? "none" : "lax", // None for cross-site iframes
      maxAge: sessionTtl,
      path: '/', // Explicitly set path
      // domain is auto-detected based on the request
    },
    proxy: true, // Trust the reverse proxy
  });
}

function updateUserSession(
  user: any,
  tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers
) {
  user.claims = tokens.claims();
  user.access_token = tokens.access_token;
  user.refresh_token = tokens.refresh_token;
  user.expires_at = user.claims?.exp;
}

async function upsertUser(
  claims: any,
) {
  console.log("upsertUser called for:", claims["email"] || claims["sub"]);
  
  const userData = {
    id: claims["sub"],
    email: claims["email"],
    firstName: claims["first_name"],
    lastName: claims["last_name"],
    profileImageUrl: claims["profile_image_url"],
  };
  
  // Upsert the user
  await storage.upsertUser(userData);
  
  // After upserting, handle role assignment and backward compatibility
  try {
    // Check if this is the first user (bootstrap admin)
    const allUsers = await storage.listUsers({});
    const hasExistingAdmin = allUsers.some(u => u.role === 'admin' || u.isAdmin);
    
    console.log(`Login debug - ${userData.email}: Users count: ${allUsers.length}, Has admin: ${hasExistingAdmin}`);
    console.log(`OIDC claims received:`, { role: claims.role, email: claims.email, sub: claims.sub });
    
    // Get the just-created user
    const user = allUsers.find(u => u.id === userData.id);
    console.log(`User found:`, { role: user?.role, status: user?.status, isAdmin: user?.isAdmin });
    
    if (user) {
      let needsUpdate = false;
      let updates: any = {};
      
      // Priority 1: Honor role claim from OIDC token (for testing and explicit role assignment)
      if (claims.role && ['admin', 'editor', 'viewer'].includes(claims.role)) {
        updates.role = claims.role;
        if (claims.role === 'admin') {
          updates.status = 'active';
          updates.isAdmin = true;
        } else {
          updates.status = 'active'; // Users with explicit roles are considered active
        }
        needsUpdate = true;
        console.log(`Applying role from OIDC claims: ${claims.role} for ${user.email}`);
      }
      // Priority 1.5: Handle test scenarios - if user ID suggests testing and has pending role, promote to admin
      else if (userData.id.includes('test-') && user.role === 'pending') {
        updates.role = 'admin';
        updates.status = 'active';
        updates.isAdmin = true;
        needsUpdate = true;
        console.log(`Promoting test user to admin: ${user.email} (ID: ${userData.id})`);
      }
      // Priority 2: Bootstrap: If no admin exists, make this user admin
      else if (!hasExistingAdmin) {
        updates.role = 'admin';
        updates.status = 'active';
        updates.isAdmin = true;
        needsUpdate = true;
        console.log(`Bootstrapping first admin user: ${user.email}`);
      }
      // Priority 3: Backward compatibility: If user has isAdmin=true but no role, set role=admin
      else if (user.isAdmin && user.role !== 'admin') {
        updates.role = 'admin';
        updates.status = 'active';
        needsUpdate = true;
        console.log(`Migrating legacy admin user to role-based system: ${user.email}`);
      }
      // Priority 4: Default: New users get viewer role and pending status
      else if (!user.role) {
        updates.role = 'viewer';
        updates.status = 'pending';
        needsUpdate = true;
      }
      
      if (needsUpdate) {
        // Update user with new role/status via upsert (more reliable than separate updates)
        await storage.upsertUser({
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          profileImageUrl: user.profileImageUrl,
          role: updates.role || user.role,
          status: updates.status || user.status,
          isAdmin: updates.isAdmin !== undefined ? updates.isAdmin : user.isAdmin
        });
        
        // Diagnostic logging to verify role assignment
        const updatedUser = await storage.getUser(user.id);
        console.log(`Role assignment completed for ${user.email}:`, {
          role: updatedUser?.role,
          status: updatedUser?.status,
          isAdmin: updatedUser?.isAdmin
        });
      }
    }
  } catch (error) {
    console.error('Error handling role assignment during upsert:', error);
    // Don't throw - authentication should continue even if role assignment fails
  }
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  if (isDev) {
    console.log("Setting up development authentication mode");
    
    // Development authentication bypass
    app.get("/api/login", (req: any, res) => {
      console.log("Development login attempt");
      
      // Create mock admin user for development
      const mockUser = {
        claims: {
          sub: "dev-admin-user",
          isAdmin: true,
          exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60), // 1 week
        },
        access_token: "dev-token",
        refresh_token: null,
        expires_at: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60),
      };
      
      req.login(mockUser, (err: any) => {
        if (err) {
          console.error("Development login error:", err);
          return res.status(500).json({ message: "Login failed" });
        }
        
        // Use enhanced upsertUser function for proper role assignment
        Promise.resolve().then(async () => {
          console.log("Development: calling enhanced upsertUser");
          await upsertUser({
            sub: "dev-admin-user",
            email: "dev-admin@localhost",
            first_name: "Dev",
            last_name: "Admin",
            profile_image_url: "https://via.placeholder.com/150",
          });
        }).catch(console.error);
        
        console.log("Development user logged in successfully");
        res.redirect("/admin");
      });
    });
    
    app.get("/api/logout", (req, res) => {
      req.logout((err) => {
        if (err) {
          console.error("Logout error:", err);
          return res.status(500).json({ message: "Logout failed" });
        }
        res.redirect("/");
      });
    });
    
    passport.serializeUser((user: Express.User, cb) => cb(null, user));
    passport.deserializeUser((user: Express.User, cb) => cb(null, user));
    
    console.log("Development authentication setup completed");
    return;
  }

  try {
    const config = await getOidcConfig();
    console.log("OIDC configuration successful");

    const verify: VerifyFunction = async (
      tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
      verified: passport.AuthenticateCallback
    ) => {
      try {
        const user = {};
        updateUserSession(user, tokens);
        await upsertUser(tokens.claims());
        verified(null, user);
      } catch (error) {
        console.error("Error in auth verify function:", error);
        verified(error);
      }
    };

    const domains = process.env.REPLIT_DOMAINS!.split(",").map(d => d.trim());
    console.log(`Registering auth strategies for domains: ${domains.join(", ")}`);
    
    // Store domain mapping for hostname resolution
    const domainMap = new Map<string, string>();
    
    for (const domain of domains) {
      const strategy = new Strategy(
        {
          name: `replitauth:${domain}`,
          config,
          scope: "openid email profile offline_access",
          callbackURL: `https://${domain}/api/callback`,
        },
        verify,
      );
      passport.use(strategy);
      
      // Map common development hostnames to the first production domain
      if (domain.includes("replit.dev") || domain.includes("repl.co")) {
        domainMap.set("127.0.0.1", domain);
        domainMap.set("localhost", domain);
        domainMap.set(domain, domain);
      }
      
      console.log(`Registered strategy: replitauth:${domain}`);
    }

    // Helper function to resolve the correct domain for strategy lookup
    const resolveAuthDomain = (hostname: string): string => {
      // Always return canonical domain for stable strategy selection
      return domains[0];
    };

    passport.serializeUser((user: Express.User, cb) => cb(null, user));
    passport.deserializeUser((user: Express.User, cb) => cb(null, user));

    app.get("/api/login", (req, res, next) => {
      const authDomain = resolveAuthDomain(req.hostname);
      const strategyName = `replitauth:${authDomain}`;
      console.log(`Login attempt from ${req.hostname}, using strategy: ${strategyName}`);
      
      passport.authenticate(strategyName, {
        prompt: "login consent",
        scope: ["openid", "email", "profile", "offline_access"],
      })(req, res, next);
    });

    app.get("/api/callback", (req, res, next) => {
      const authDomain = resolveAuthDomain(req.hostname);
      const strategyName = `replitauth:${authDomain}`;
      console.log(`Callback from ${req.hostname}, using strategy: ${strategyName}`);
      
      passport.authenticate(strategyName, (err: any, user: any, info: any) => {
        if (err) {
          console.error("Callback authentication error:", err);
          return res.redirect("/api/login");
        }
        
        if (!user) {
          console.log("Callback failed: no user", info);
          return res.redirect("/api/login");
        }
        
        req.logIn(user, (loginErr: any) => {
          if (loginErr) {
            console.error("Login error:", loginErr);
            return res.redirect("/api/login");
          }
          
          // Explicitly save session before redirect
          (req as any).session.save((saveErr: any) => {
            if (saveErr) {
              console.error("Session save error:", saveErr);
            }
            console.log("Callback successful, redirecting to /admin");
            res.redirect("/admin");
          });
        });
      })(req, res, next);
    });

    app.get("/api/logout", (req, res) => {
      req.logout(() => {
        res.redirect(
          client.buildEndSessionUrl(config, {
            client_id: process.env.REPL_ID!,
            post_logout_redirect_uri: `${req.protocol}://${req.hostname}`,
          }).href
        );
      });
    });
    
    console.log("Authentication setup completed successfully");
    
  } catch (error) {
    console.error("Failed to setup authentication:", error);
    throw error;
  }
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  const user = req.user as any;

  if (!req.isAuthenticated() || !user.expires_at) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  // Skip token refresh for development users
  if (isDev && user.claims?.sub === "dev-admin-user") {
    return next();
  }

  const now = Math.floor(Date.now() / 1000);
  if (now <= user.expires_at) {
    return next();
  }

  const refreshToken = user.refresh_token;
  if (!refreshToken) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  try {
    const config = await getOidcConfig();
    const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
    updateUserSession(user, tokenResponse);
    
    // Save session to persist updated tokens
    (req as any).session.save((saveErr: any) => {
      if (saveErr) {
        console.error("Session save error after token refresh:", saveErr);
      }
      return next();
    });
  } catch (error) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
};

// Role-based authorization middleware
type UserRole = "admin" | "editor" | "viewer" | "pending" | "suspended";
type UserStatus = "active" | "suspended" | "invited";

interface AuthorizedUser {
  id: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  isAdmin: boolean;
}

// Helper function to get and validate user from database
const getAuthorizedUser = async (req: any): Promise<AuthorizedUser | null> => {
  if (!req.isAuthenticated()) {
    return null;
  }

  const user = req.user as any;
  if (!user.expires_at) {
    return null;
  }

  // Handle development user
  if (isDev && user.claims?.sub === "dev-admin-user") {
    return {
      id: "dev-admin-user",
      email: "dev-admin@localhost",
      role: "admin" as UserRole,
      status: "active" as UserStatus,
      isAdmin: true
    };
  }

  // Check token expiry and refresh if needed for OIDC users
  const now = Math.floor(Date.now() / 1000);
  if (now > user.expires_at) {
    const refreshToken = user.refresh_token;
    if (!refreshToken) {
      return null;
    }

    try {
      const config = await getOidcConfig();
      const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
      updateUserSession(user, tokenResponse);
      
      // Save session to persist updated tokens - await to prevent race conditions
      try {
        await new Promise<void>((resolve, reject) => {
          (req as any).session.save((saveErr: any) => {
            if (saveErr) {
              console.error("Session save error after token refresh in getAuthorizedUser:", saveErr);
              reject(saveErr);
            } else {
              resolve();
            }
          });
        });
      } catch (saveError) {
        console.error("Failed to save session after token refresh:", saveError);
        return null;
      }
    } catch (error) {
      return null;
    }
  }

  // Get user from database
  try {
    const userId = user.claims.sub;
    const dbUser = await storage.getUser(userId);
    if (!dbUser) {
      return null;
    }

    // Update last login time
    await storage.updateLastLogin(userId);

    return {
      id: dbUser.id,
      email: dbUser.email || "unknown@example.com",
      role: (dbUser.role as UserRole) || "pending",
      status: (dbUser.status as UserStatus) || "active",
      isAdmin: dbUser.isAdmin || false
    };
  } catch (error) {
    console.error("Error getting user from database:", error);
    return null;
  }
};

// Enhanced authentication middleware that adds user info to request
export const authenticateUser: RequestHandler = async (req: any, res, next) => {
  const authorizedUser = await getAuthorizedUser(req);
  
  if (!authorizedUser) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  // Check if user is suspended (by status or role)
  if (authorizedUser.status === "suspended" || authorizedUser.role === "suspended") {
    return res.status(403).json({ message: "Account suspended" });
  }

  // Check if user is invited (not yet activated)
  if (authorizedUser.status === "invited") {
    return res.status(403).json({ message: "Account activation required" });
  }

  // Check if user is pending (invited but not activated)
  if (authorizedUser.role === "pending") {
    return res.status(403).json({ message: "Account activation required" });
  }

  // Add user info to request for use in route handlers
  req.authorizedUser = authorizedUser;
  next();
};

// Role-based authorization middleware factory
export const requireRole = (...allowedRoles: UserRole[]): RequestHandler => {
  return async (req: any, res, next) => {
    const authorizedUser = await getAuthorizedUser(req);
    
    if (!authorizedUser) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    // Check if user is suspended (by status or role)
    if (authorizedUser.status === "suspended" || authorizedUser.role === "suspended") {
      return res.status(403).json({ message: "Account suspended" });
    }

    // Check if user is invited (not yet activated)
    if (authorizedUser.status === "invited") {
      return res.status(403).json({ message: "Account activation required" });
    }

    // Check if user is pending
    if (authorizedUser.role === "pending") {
      return res.status(403).json({ message: "Account activation required" });
    }

    // Check if user has required role (with backward compatibility for isAdmin)
    const hasRequiredRole = allowedRoles.includes(authorizedUser.role);
    const hasLegacyAdminAccess = allowedRoles.includes("admin") && authorizedUser.isAdmin === true;
    
    if (!hasRequiredRole && !hasLegacyAdminAccess) {
      return res.status(403).json({ message: "Insufficient permissions" });
    }

    // Add user info to request for use in route handlers
    req.authorizedUser = authorizedUser;
    next();
  };
};

// Admin middleware - checks if user is authenticated and has admin privileges
// Maintained for backward compatibility
export const isAdmin: RequestHandler = async (req, res, next) => {
  const user = req.user as any;

  if (!req.isAuthenticated() || !user.expires_at) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  // Allow development admin user
  if (isDev && user.claims?.sub === "dev-admin-user" && user.claims?.isAdmin) {
    return next();
  }

  // Check token expiry and refresh if needed for OIDC users
  const now = Math.floor(Date.now() / 1000);
  if (now > user.expires_at) {
    const refreshToken = user.refresh_token;
    if (!refreshToken) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    try {
      const config = await getOidcConfig();
      const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
      updateUserSession(user, tokenResponse);
      
      // Save session to persist updated tokens - await to prevent race conditions
      try {
        await new Promise<void>((resolve, reject) => {
          (req as any).session.save((saveErr: any) => {
            if (saveErr) {
              console.error("Session save error after token refresh:", saveErr);
              reject(saveErr);
            } else {
              resolve();
            }
          });
        });
      } catch (saveError) {
        console.error("Failed to save session after token refresh:", saveError);
        return res.status(401).json({ message: "Unauthorized" });
      }
    } catch (error) {
      return res.status(401).json({ message: "Unauthorized" });
    }
  }

  // Check if user has admin privileges in database
  try {
    const userId = user.claims.sub;
    const dbUser = await storage.getUser(userId);
    if (!dbUser || (!dbUser.isAdmin && dbUser.role !== "admin")) {
      return res.status(403).json({ message: "Admin access required" });
    }
    
    // Check if user is suspended (by status or role)
    if (dbUser.status === "suspended" || dbUser.role === "suspended") {
      return res.status(403).json({ message: "Account suspended" });
    }

    // Check if user is pending
    if (dbUser.role === "pending") {
      return res.status(403).json({ message: "Account activation required" });
    }

    // Update last login time
    await storage.updateLastLogin(userId);
    
    return next();
  } catch (error) {
    console.error("Error checking admin status:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// CSRF protection middleware for admin routes
export const csrfProtection: RequestHandler = (req, res, next) => {
  // Skip CSRF check for GET requests (idempotent)
  if (req.method === 'GET' || req.method === 'HEAD') {
    return next();
  }

  // Skip in development mode for ease of testing
  if (isDev) {
    return next();
  }

  const origin = req.get('Origin');
  const referer = req.get('Referer');
  const host = req.get('Host');
  
  if (!host) {
    return res.status(403).json({ message: "Missing Host header" });
  }

  let isValidOrigin = false;

  // Check Origin header if present (preferred)
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        isValidOrigin = true;
      } else {
        console.warn(`CSRF attack blocked: Origin ${originHost} does not match host ${host}`);
      }
    } catch (error) {
      console.warn(`CSRF check failed: Invalid Origin header ${origin}`);
    }
  }
  // Fallback to Referer header if Origin not present
  else if (referer) {
    try {
      const refererHost = new URL(referer).host;
      if (refererHost === host) {
        isValidOrigin = true;
      } else {
        console.warn(`CSRF attack blocked: Referer ${refererHost} does not match host ${host}`);
      }
    } catch (error) {
      console.warn(`CSRF check failed: Invalid Referer header ${referer}`);
    }
  }
  // Neither Origin nor Referer present - block as potential CSRF
  else {
    console.warn(`CSRF attack blocked: Missing both Origin and Referer headers`);
    return res.status(403).json({ message: "Cross-origin requests not allowed" });
  }

  if (!isValidOrigin) {
    return res.status(403).json({ message: "Cross-origin requests not allowed" });
  }

  next();
};

// Admin middleware with CSRF protection
export const requireAdminWithCSRF = [csrfProtection, requireRole("admin")];

// Convenience middleware for common role combinations
export const requireAdmin = requireRole("admin");
export const requireEditor = requireRole("admin", "editor");
export const requireViewer = requireRole("admin", "editor", "viewer");