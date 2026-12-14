import { beforeEach, describe, expect, it, vi } from "vitest";
import { isOpenAt, type OpeningHours } from "../modules/business/business.hours";
import { BUSINESS_REPOSITORY } from "../modules/business/business.repository";
import { openingHoursSchema } from "../modules/business/business.schema";
import { BUSINESS_SERVICE } from "../modules/business/business.service";
import { ENGAGEMENT_REPOSITORY } from "../modules/engagement/engagement.repository";
import { ENGAGEMENT_SERVICE } from "../modules/engagement/engagement.service";
import type { PublicShop } from "../modules/engagement/engagement.types";

/** A moment in Indian time (UTC+05:30). */
const ist = (isoLocal: string) => new Date(`${isoLocal}+05:30`);

// 2026-12-14 is a Monday.
const everyDay: OpeningHours = { days: [0, 1, 2, 3, 4, 5, 6], openTime: "10:00", closeTime: "18:00" };

describe("isOpenAt", () => {
  it("is open between opening and closing time", () => {
    expect(isOpenAt(everyDay, ist("2026-12-14T10:00:00"))).toBe(true);
    expect(isOpenAt(everyDay, ist("2026-12-14T17:59:00"))).toBe(true);
  });

  it("is closed at and after closing time, and before opening", () => {
    expect(isOpenAt(everyDay, ist("2026-12-14T18:00:00"))).toBe(false);
    expect(isOpenAt(everyDay, ist("2026-12-14T21:30:00"))).toBe(false);
    expect(isOpenAt(everyDay, ist("2026-12-14T09:59:00"))).toBe(false);
  });

  it("uses Indian time, not the server's clock", () => {
    // 13:00 UTC is 18:30 in India: closed.
    expect(isOpenAt(everyDay, new Date("2026-12-14T13:00:00Z"))).toBe(false);
  });

  it("is closed on days the shop does not open", () => {
    const weekdays = { ...everyDay, days: [1, 2, 3, 4, 5] };
    expect(isOpenAt(weekdays, ist("2026-12-13T12:00:00"))).toBe(false); // Sunday
    expect(isOpenAt(weekdays, ist("2026-12-14T12:00:00"))).toBe(true); // Monday
  });

  it("handles shops open past midnight", () => {
    const lateNight = { days: [5], openTime: "18:00", closeTime: "02:00" }; // Friday night
    expect(isOpenAt(lateNight, ist("2026-12-18T23:00:00"))).toBe(true); // Friday
    expect(isOpenAt(lateNight, ist("2026-12-19T01:30:00"))).toBe(true); // early Saturday
    expect(isOpenAt(lateNight, ist("2026-12-19T02:00:00"))).toBe(false);
    expect(isOpenAt(lateNight, ist("2026-12-19T23:00:00"))).toBe(false); // Saturday night
  });
});

describe("openingHoursSchema", () => {
  it("accepts valid hours and removes duplicate days", () => {
    expect(
      openingHoursSchema.parse({ days: [3, 1, 1], openTime: "09:30", closeTime: "18:00" }),
    ).toEqual({ days: [1, 3], openTime: "09:30", closeTime: "18:00" });
  });

  it.each([
    { days: [], openTime: "09:00", closeTime: "18:00" },
    { days: [7], openTime: "09:00", closeTime: "18:00" },
    { days: [1], openTime: "6 PM", closeTime: "18:00" },
    { days: [1], openTime: "24:00", closeTime: "18:00" },
    { days: [1], openTime: "09:00", closeTime: "09:00" },
  ])("rejects %j", (body) => {
    expect(openingHoursSchema.safeParse(body).success).toBe(false);
  });
});

describe("saving opening hours", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("asks for store details first when the owner has no shop", async () => {
    vi.spyOn(BUSINESS_REPOSITORY, "setOwnedOpeningHours").mockRejectedValue(
      new Error("Uncaught Error: BUSINESS_NOT_FOUND"),
    );
    await expect(
      BUSINESS_SERVICE.setOwnedOpeningHours(everyDay, "token"),
    ).rejects.toMatchObject({ code: "BUSINESS_NOT_FOUND", statusCode: 404 });
  });
});

describe("public shop open status", () => {
  beforeEach(() => vi.restoreAllMocks());

  const shop: PublicShop = {
    id: "biz1",
    name: "Meri Dukaan",
    category: "General Store",
    address: "Hazratganj",
    openingHours: everyDay,
    photoUrl: null,
    followerCount: 1,
    following: false,
    flyers: [],
  };

  it("reports the shop as closed after closing time", async () => {
    vi.spyOn(ENGAGEMENT_REPOSITORY, "getPublicShop").mockResolvedValue(shop);
    const view = await ENGAGEMENT_SERVICE.getPublicShop("biz1", ist("2026-12-14T19:00:00"));
    expect(view.openNow).toBe(false);
  });

  it("reports the shop as open during its hours", async () => {
    vi.spyOn(ENGAGEMENT_REPOSITORY, "getPublicShop").mockResolvedValue(shop);
    const view = await ENGAGEMENT_SERVICE.getPublicShop("biz1", ist("2026-12-14T12:00:00"));
    expect(view.openNow).toBe(true);
  });

  it("has no open status until the owner saves hours", async () => {
    vi.spyOn(ENGAGEMENT_REPOSITORY, "getPublicShop").mockResolvedValue({ ...shop, openingHours: null });
    const view = await ENGAGEMENT_SERVICE.getPublicShop("biz1");
    expect(view.openNow).toBeNull();
  });
});
