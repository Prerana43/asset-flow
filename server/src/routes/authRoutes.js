import express from "express";

import {
  register,
  login,
  getMembers,
} from "../controllers/authController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);

router.get(
  "/members",
  protect,
  authorize("LIBRARIAN"),
  getMembers
);

router.get("/me", protect, (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});

export default router;