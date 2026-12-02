
import express from "express";
import {
  getOverdueAlerts,
  dismissOverdueAlert,
} from "../controllers/alertController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.use(authorize("LIBRARIAN"));

router.get("/", getOverdueAlerts);
router.patch("/:id/dismiss", dismissOverdueAlert);

export default router;
