import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { assertServerSecret } from "./serverAuth";

export const getUserByClerkId = query({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity || identity.subject !== args.clerkId) {
      throw new Error('FORBIDDEN');
    }
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();
    return user;
  },
});

/** Server-only: which social publishing mode applies to this owner. */
export const getSocialMode = query({
  args: { clerkId: v.string(), serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();
    return user?.socialMode ?? "OWN";
  },
});

export const getCurrentUserRole = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error('UNAUTHORIZED');
    }
    const user = await ctx.db
      .query('users')
      .withIndex('by_clerk_id', (q) => q.eq('clerkId', identity.subject))
      .unique();
    if (!user) {
      return { role: null, status: null };
    }
    if (user.status === 'SUSPENDED' || user.status === 'DELETED' || user.status === 'INACTIVE') {
      return { role: null, status: user.status };
    }
    return { role: user.role, status: user.status ?? 'ACTIVE' };
  },
});

export const createUser = mutation({
  args: {
    clerkId: v.string(),
    email: v.optional(v.string()),
    displayName: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
    role: v.union(
      v.literal("OWNER"),
      v.literal("CUSTOMER"),
      v.literal("ADMIN")
    ),
    status: v.optional(
      v.union(
        v.literal("ACTIVE"),
        v.literal("PENDING"),
        v.literal("INACTIVE"),
        v.literal("SUSPENDED"),
        v.literal("DELETED")
      )
    ),
    createdAt: v.union(v.string(), v.number()),
    updatedAt: v.union(v.string(), v.number()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity || identity.subject !== args.clerkId) {
      throw new Error('FORBIDDEN');
    }
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();

    if (existing) {
      throw new Error(`User with clerkId ${args.clerkId} already exists.`);
    }

    // New owners publish through Eddy's official Meta accounts. Set here on the
    // server so a client cannot choose its own mode.
    const userId = await ctx.db.insert("users", {
      ...args,
      ...(args.role === "OWNER" ? { socialMode: "EDDY_OFFICIAL" as const } : {}),
    });
    return userId;
  },
});

export const updateUser = mutation({
  args: {
    clerkId: v.string(),
    email: v.optional(v.string()),
    displayName: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
    status: v.optional(
      v.union(
        v.literal("ACTIVE"),
        v.literal("PENDING"),
        v.literal("INACTIVE"),
        v.literal("SUSPENDED"),
        v.literal("DELETED")
      )
    ),
    updatedAt: v.union(v.string(), v.number()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity || identity.subject !== args.clerkId) {
      throw new Error('FORBIDDEN');
    }
    const { clerkId, ...fieldsToUpdate } = args;
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", clerkId))
      .first();

    if (!user) {
      throw new Error(`User with clerkId ${clerkId} not found.`);
    }

    await ctx.db.patch(user._id, fieldsToUpdate);
    return user._id;
  },
});

const USERNAME_PATTERN = /^[a-z0-9_.]{3,20}$/;

/** The signed-in user claims a unique public username (customers show it on reviews). */
export const setUsername = mutation({
  args: { username: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("UNAUTHORIZED");
    const username = args.username.trim().toLowerCase();
    if (!USERNAME_PATTERN.test(username)) throw new Error("USERNAME_INVALID");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();
    if (!user) throw new Error("USER_NOT_FOUND");
    if (user.username === username) return { username };

    const taken = await ctx.db
      .query("users")
      .withIndex("by_username", (q) => q.eq("username", username))
      .first();
    if (taken && taken._id !== user._id) throw new Error("USERNAME_TAKEN");

    await ctx.db.patch(user._id, { username, updatedAt: new Date().toISOString() });
    return { username };
  },
});

/** Server-only: usernames for a set of Clerk ids, for showing customers to owners. */
export const getUsernames = query({
  args: { clerkIds: v.array(v.string()), serverSecret: v.string() },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const unique = [...new Set(args.clerkIds)].slice(0, 200);
    const entries = await Promise.all(
      unique.map(async (clerkId) => {
        const user = await ctx.db
          .query("users")
          .withIndex("by_clerk_id", (q) => q.eq("clerkId", clerkId))
          .first();
        return user?.username ? ([clerkId, user.username] as const) : null;
      }),
    );
    return Object.fromEntries(entries.filter((entry) => entry !== null));
  },
});
