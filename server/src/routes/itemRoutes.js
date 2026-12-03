
import express from "express";

import {
  getItems,
  getItemById,
  getLibrarians,
  createItem,
  updateItem,
  archiveItem,
  restoreItem,
  assignCustodians,
  importItemsCSV,
} from "../controllers/itemController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

import upload from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.use(protect);

// CSV import
router.post(
  "/import",
  authorize("LIBRARIAN"),
  upload.single("file"),
  importItemsCSV
);

// Get librarians for custodian assignment.
// Keep this before /:id.
router.get(
  "/librarians",
  authorize("LIBRARIAN"),
  getLibrarians
);

// Catalogue
router.get("/", getItems);
router.get("/:id", getItemById);

// Catalogue management
router.post("/", authorize("LIBRARIAN"), createItem);
router.put("/:id", authorize("LIBRARIAN"), updateItem);

router.patch(
  "/:id/archive",
  authorize("LIBRARIAN"),
  archiveItem
);

router.patch(
  "/:id/restore",
  authorize("LIBRARIAN"),
  restoreItem
);

// Custodian management
router.put(
  "/:id/custodians",
  authorize("LIBRARIAN"),
  assignCustodians
);

export default router;
