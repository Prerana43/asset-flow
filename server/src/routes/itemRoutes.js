
import express from "express";

import {
  getItems,
  getItemById,
  createItem,
  updateItem,
  archiveItem,
  restoreItem,
  assignCustodians,
} from "../controllers/itemController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

import upload from "../middleware/uploadMiddleware.js";
import { importItemsCSV } from "../controllers/itemController.js"; 

const router = express.Router();

// All catalogue routes require login
router.use(protect);

// Members and librarians can view catalogue items
router.post(
  "/import",
  authorize("LIBRARIAN"),
  upload.single("file"),
  importItemsCSV
);
router.get("/", getItems);
router.get("/:id", getItemById);

// Only librarians can manage catalogue items
router.post("/", authorize("LIBRARIAN"), createItem);
router.put("/:id", authorize("LIBRARIAN"), updateItem);
router.patch("/:id/archive", authorize("LIBRARIAN"), archiveItem);
router.patch("/:id/restore", authorize("LIBRARIAN"), restoreItem);
router.put(
  "/:id/custodians",
  authorize("LIBRARIAN"),
  assignCustodians
);

export default router;
