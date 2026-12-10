import type { NextFunction, Request, Response } from "express";
import { businessIdParamsSchema, followBodySchema } from "./engagement.schema";
import { ENGAGEMENT_SERVICE } from "./engagement.service";

const ok = (res: Response, data: unknown, status = 200) =>
  res.status(status).json({ success: true, data, error: null });

export const ENGAGEMENT_CONTROLLER = {
  getPublicShop: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { businessId } = businessIdParamsSchema.parse(req.params);
      return ok(res, { shop: await ENGAGEMENT_SERVICE.getPublicShop(businessId) });
    } catch (error) {
      return next(error);
    }
  },

  getFollowState: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { businessId } = businessIdParamsSchema.parse(req.params);
      return ok(res, await ENGAGEMENT_SERVICE.getFollowState(req.user!.id, businessId));
    } catch (error) {
      return next(error);
    }
  },

  follow: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { businessId } = businessIdParamsSchema.parse(req.params);
      const { source } = followBodySchema.parse(req.body ?? {});
      return ok(res, await ENGAGEMENT_SERVICE.follow(req.user!.id, businessId, source));
    } catch (error) {
      return next(error);
    }
  },

  unfollow: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { businessId } = businessIdParamsSchema.parse(req.params);
      return ok(res, await ENGAGEMENT_SERVICE.unfollow(req.user!.id, businessId));
    } catch (error) {
      return next(error);
    }
  },

  getFeed: async (req: Request, res: Response, next: NextFunction) => {
    try {
      return ok(res, await ENGAGEMENT_SERVICE.getFeed(req.user!.id));
    } catch (error) {
      return next(error);
    }
  },

  getOwnerFollowerCount: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const followerCount = await ENGAGEMENT_SERVICE.getOwnerFollowerCount(req.user!.id);
      return ok(res, { followerCount });
    } catch (error) {
      return next(error);
    }
  },
};
