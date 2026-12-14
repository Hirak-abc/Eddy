import { afterEach, describe, expect, it, vi } from "vitest";
import { IDENTITY_REPOSITORY } from "../modules/identity/identity.repository";
import { usernameSchema } from "../modules/identity/identity.schema";
import { IDENTITY_SERVICE } from "../modules/identity/identity.service";
import { REVIEWS_REPOSITORY } from "../modules/reviews/reviews.repository";
import { REVIEWS_SERVICE } from "../modules/reviews/reviews.service";

vi.mock("../integrations/clerk/client", () => ({ clerkClient: null }));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("username validation", () => {
  it("lowercases and trims, and accepts letters, numbers, dots and underscores", () => {
    expect(usernameSchema.parse({ username: "  Hirak_N.99 " }).username).toBe("hirak_n.99");
  });

  it("rejects names that are too short, too long or use other characters", () => {
    expect(usernameSchema.safeParse({ username: "ab" }).success).toBe(false);
    expect(usernameSchema.safeParse({ username: "a".repeat(21) }).success).toBe(false);
    expect(usernameSchema.safeParse({ username: "hi there" }).success).toBe(false);
    expect(usernameSchema.safeParse({ username: "user@1" }).success).toBe(false);
  });
});

describe("setting a username", () => {
  it("maps a taken username to a 409", async () => {
    vi.spyOn(IDENTITY_REPOSITORY, "setUsername").mockRejectedValue(
      new Error("[CONVEX M(users:setUsername)] Uncaught Error: USERNAME_TAKEN"),
    );
    await expect(IDENTITY_SERVICE.setUsername("taken", "token")).rejects.toMatchObject({
      code: "USERNAME_TAKEN",
      statusCode: 409,
    });
  });

  it("passes unknown errors through", async () => {
    vi.spyOn(IDENTITY_REPOSITORY, "setUsername").mockRejectedValue(new Error("network down"));
    await expect(IDENTITY_SERVICE.setUsername("fine", "token")).rejects.toThrow("network down");
  });
});

describe("public customer names", () => {
  it("prefixes usernames with @ and skips customers without one", async () => {
    vi.spyOn(IDENTITY_REPOSITORY, "getUsernames").mockResolvedValue({ user_a: "hirak" });
    await expect(IDENTITY_SERVICE.getPublicNames(["user_a", "user_b"])).resolves.toEqual({
      user_a: "@hirak",
    });
  });

  it("returns no names instead of failing when the lookup fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(IDENTITY_REPOSITORY, "getUsernames").mockRejectedValue(new Error("down"));
    await expect(IDENTITY_SERVICE.getPublicNames(["user_a"])).resolves.toEqual({});
  });

  it("stores the username on a new review", async () => {
    vi.spyOn(IDENTITY_REPOSITORY, "getUsernames").mockResolvedValue({ user_a: "hirak" });
    const create = vi.spyOn(REVIEWS_REPOSITORY, "createForScan").mockResolvedValue({
      id: "r1",
      businessName: "Shop",
      rating: 5,
      comment: null,
      createdAt: "2026-12-10T00:00:00.000Z",
    });
    await REVIEWS_SERVICE.create("user_a", { scanId: "scan-1", rating: 5 });
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ customerName: "@hirak" }));
  });

  it("shows owners each reviewer's current username, keeping the stored name otherwise", async () => {
    vi.spyOn(REVIEWS_REPOSITORY, "listForOwner").mockResolvedValue([
      { id: "r1", customerId: "user_a", customerName: "be22cs2455", rating: 5, comment: null, createdAt: "x" },
      { id: "r2", customerId: "user_b", customerName: "Customer 123456", rating: 4, comment: null, createdAt: "y" },
    ]);
    vi.spyOn(IDENTITY_REPOSITORY, "getUsernames").mockResolvedValue({ user_a: "hirak" });

    const reviews = await REVIEWS_SERVICE.listForOwner("owner_1");
    expect(reviews.map((review) => review.customerName)).toEqual(["@hirak", "Customer 123456"]);
  });
});
