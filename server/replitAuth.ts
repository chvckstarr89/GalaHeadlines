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
  await storage.upsertUser({
    id: claims["sub"],
    email: claims["email"],
    firstName: claims["first_name"],
    lastName: claims["last_name"],
    profileImageUrl: claims["profile_image_url"],
  });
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
        
        // Ensure user exists in storage and track login session
        storage.upsertUser({
          id: "dev-admin-user",
          email: "dev-admin@localhost",
          firstName: "Dev",
          lastName: "Admin",
          profileImageUrl: "https://via.placeholder.com/150",
        }).then(() => {
          // Track the login session
          return storage.updateUserLogin("dev-admin-user");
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
        
        // Track the login session
        const userId = tokens.claims()?.sub;
        if (userId) {
          await storage.updateUserLogin(userId);
        }
        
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
    return next();
  } catch (error) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
};

// Admin middleware - checks if user is authenticated and has admin privileges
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
    } catch (error) {
      return res.status(401).json({ message: "Unauthorized" });
    }
  }

  // Check if user has admin privileges in database
  try {
    const userId = user.claims.sub;
    const dbUser = await storage.getUser(userId);
    if (!dbUser || !dbUser.isAdmin) {
      return res.status(403).json({ message: "Admin access required" });
    }
    return next();
  } catch (error) {
    console.error("Error checking admin status:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};