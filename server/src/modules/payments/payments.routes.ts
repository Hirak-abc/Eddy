import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { PAYMENTS_CONTROLLER } from "./payments.controller";

/** Mounted at /api/subscription. */
const router = Router();

router.get("/", authenticate, authorize(["OWNER"]), PAYMENTS_CONTROLLER.getSubscription);

export default router;
