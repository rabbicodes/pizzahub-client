import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins/jwt";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { connectMongo } from "./db";

// Better Auth lives ONLY in this Next.js application. The Express backend
// contains no Better Auth code; it verifies JWTs from this config's JWKS
// endpoint using `jose`. The MongoDB adapter reuses this app's singleton
// client (see lib/db.ts) — no second client, no second database.

const { client, db } = await connectMongo();

const ALLOWED_SIGNUP_ROLES = ["customer", "vendor"] as const;

export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  database: mongodbAdapter(db, { client }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    maxPasswordLength: 128,
  },
  // BA defaults (max 3 sign-ups per 10s window) break legitimate multi-account
  // flows; keep brute-force protection with per-minute budgets instead.
  rateLimit: {
    window: 60,
    max: 100,
    customRules: {
      "/sign-up/email": { window: 60, max: 15 },
      "/sign-in/email": { window: 60, max: 30 },
      "/token": { window: 60, max: 300 },
    },
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "customer",
        input: true,
        fieldName: "role",
      },
      isBlocked: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
        fieldName: "isBlocked",
      },
      businessName: {
        type: "string",
        required: false,
        input: true,
        fieldName: "businessName",
      },
      subscriptionPlan: {
        type: "string",
        required: false,
        defaultValue: "free",
        input: false,
        fieldName: "subscriptionPlan",
      },
      subscriptionExpiresAt: {
        type: "date",
        required: false,
        input: false,
        fieldName: "subscriptionExpiresAt",
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const requestedRole = (user as Record<string, unknown>).role;
          // Public registration can never create an admin (or any other role).
          if (
            requestedRole !== undefined &&
            requestedRole !== null &&
            !(ALLOWED_SIGNUP_ROLES as readonly string[]).includes(String(requestedRole))
          ) {
            return false;
          }
          return {
            data: {
              ...user,
              role: (ALLOWED_SIGNUP_ROLES as readonly string[]).includes(String(requestedRole))
                ? String(requestedRole)
                : "customer",
              subscriptionPlan: "free",
              subscriptionExpiresAt: null,
              isBlocked: false,
            },
          };
        },
      },
      update: {
        before: async (user) => {
          // Profile updates must never change role / plan / blocked status.
          const { role, subscriptionPlan, subscriptionExpiresAt, isBlocked, ...rest } =
            user as Record<string, unknown>;
          void role;
          void subscriptionPlan;
          void subscriptionExpiresAt;
          void isBlocked;
          return { data: rest };
        },
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email") {
        const password = (ctx.body as { password?: string } | undefined)?.password || "";
        if (password.length < 6 || !/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
          throw new APIError("BAD_REQUEST", {
            message: "Password must be at least 6 characters and include uppercase and lowercase letters",
          });
        }
      }
    }),
  },
  plugins: [
    jwt({
      jwt: {
        issuer: process.env.BETTER_AUTH_URL,
        audience: "pizzahub-api",
        expirationTime: "1h",
      },
      // Default key pair is EdDSA/Ed25519 at GET /api/auth/jwks — matches the
      // Express AUTH_JWKS_URL / AUTH_JWT_ALGORITHM=EdDSA configuration.
    }),
  ],
});
