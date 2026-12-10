import type { NextFunction, Request, Response } from "express";
import { createReviewBodySchema, scanIdParamsSchema } from "./reviews.schema";
import { REVIEWS_SERVICE } from "./reviews.service";

export const REVIEWS_CONTROLLER = {
  create: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = createReviewBodySchema.parse(req.body);
      const review = await REVIEWS_SERVICE.create(req.user!.id, body);
      return res.status(201).json({ success: true, data: { review }, error: null });
    } catch (error) {
      return next(error);
    }
  },

  getForScan: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { scanId } = scanIdParamsSchema.parse(req.params);
      const review = await REVIEWS_SERVICE.getForScan(req.user!.id, scanId);
      return res.status(200).json({ success: true, data: { review }, error: null });
    } catch (error) {
      return next(error);
    }
  },

  listMine: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const reviews = await REVIEWS_SERVICE.listForCustomer(req.user!.id);
      return res.status(200).json({ success: true, data: { reviews }, error: null });
    } catch (error) {
      return next(error);
    }
  },

  listForOwner: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const reviews = await REVIEWS_SERVICE.listForOwner(req.user!.id);
      return res.status(200).json({ success: true, data: { reviews }, error: null });
    } catch (error) {
      return next(error);
    }
  },
};
