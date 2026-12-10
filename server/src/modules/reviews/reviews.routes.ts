import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { REVIEWS_CONTROLLER } from "./reviews.controller";

const router = Router();
const customerOnly = [authenticate, authorize(["CUSTOMER"])];
const ownerOnly = [authenticate, authorize(["OWNER"])];

router.post("/", ...customerOnly, REVIEWS_CONTROLLER.create);
router.get("/mine", ...customerOnly, REVIEWS_CONTROLLER.listMine);
router.get("/scan/:scanId", ...customerOnly, REVIEWS_CONTROLLER.getForScan);
router.get("/owner", ...ownerOnly, REVIEWS_CONTROLLER.listForOwner);

export default router;
