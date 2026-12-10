import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { ENGAGEMENT_CONTROLLER } from "./engagement.controller";

const router = Router();
const customerOnly = [authenticate, authorize(["CUSTOMER"])];
const ownerOnly = [authenticate, authorize(["OWNER"])];

// Public shop page, reachable from a shop's own link.
router.get("/shops/:businessId", ENGAGEMENT_CONTROLLER.getPublicShop);

router.get("/feed", ...customerOnly, ENGAGEMENT_CONTROLLER.getFeed);
router.get("/followers/me", ...ownerOnly, ENGAGEMENT_CONTROLLER.getOwnerFollowerCount);
router.get("/follows/:businessId", ...customerOnly, ENGAGEMENT_CONTROLLER.getFollowState);
router.put("/follows/:businessId", ...customerOnly, ENGAGEMENT_CONTROLLER.follow);
router.delete("/follows/:businessId", ...customerOnly, ENGAGEMENT_CONTROLLER.unfollow);

export default router;
