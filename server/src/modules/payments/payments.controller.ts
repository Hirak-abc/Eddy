import type { NextFunction, Request, Response } from "express";
import { PAYMENTS_SERVICE } from "./payments.service";

export const PAYMENTS_CONTROLLER = {
  getSubscription: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await PAYMENTS_SERVICE.getBillingOverview(req.user!.id);
      return res.status(200).json({ success: true, data, error: null });
    } catch (error) {
      return next(error);
    }
  },
};
