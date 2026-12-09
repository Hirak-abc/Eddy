import { afterEach, describe, expect, it, vi } from "vitest";
import { PAYMENTS_REPOSITORY } from "../modules/payments/payments.repository";
import { PAYMENTS_SERVICE } from "../modules/payments/payments.service";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("owner billing overview", () => {
  it("returns no plan and no invoices before any verified payment", async () => {
    vi.spyOn(PAYMENTS_REPOSITORY, "getBillingOverview").mockResolvedValue({
      subscription: null,
      invoices: [],
    });

    await expect(PAYMENTS_SERVICE.getBillingOverview("owner-id")).resolves.toEqual({
      subscription: null,
      invoices: [],
    });
  });

  it("passes through the stored subscription and invoices for the owner", async () => {
    const overview = {
      subscription: {
        id: "sub-1",
        planName: "Eddy Pro",
        status: "ACTIVE" as const,
        amountPaise: 29900,
        currency: "INR",
        interval: "MONTHLY" as const,
        currentPeriodEnd: "2027-01-01T00:00:00.000Z",
      },
      invoices: [
        {
          id: "inv-1",
          amountPaise: 29900,
          currency: "INR",
          status: "PAID" as const,
          periodStart: "2026-12-01T00:00:00.000Z",
          periodEnd: "2027-01-01T00:00:00.000Z",
          invoiceUrl: null,
          createdAt: "2026-12-01T00:00:00.000Z",
        },
      ],
    };
    const read = vi
      .spyOn(PAYMENTS_REPOSITORY, "getBillingOverview")
      .mockResolvedValue(overview);

    await expect(PAYMENTS_SERVICE.getBillingOverview("owner-id")).resolves.toEqual(overview);
    expect(read).toHaveBeenCalledWith("owner-id");
  });
});
