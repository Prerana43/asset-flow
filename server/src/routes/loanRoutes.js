
import express from "express";

import {
  requestLoan,
  issueLoan,
  directIssueLoan,
  returnLoan,
  markLoanLost,
  getMyLoans,
  getAllLoans,
} from "../controllers/loanController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

// Members
router.post("/", authorize("MEMBER"), requestLoan);
router.get("/mine", authorize("MEMBER"), getMyLoans);

// Librarians
router.post("/direct", authorize("LIBRARIAN"), directIssueLoan);
router.patch("/:id/issue", authorize("LIBRARIAN"), issueLoan);
router.patch("/:id/return", authorize("LIBRARIAN"), returnLoan);
router.patch("/:id/lost", authorize("LIBRARIAN"), markLoanLost);
router.get("/", authorize("LIBRARIAN"), getAllLoans);

export default router;
