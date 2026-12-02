
import { Prisma } from "@prisma/client";
import prisma from "../config/prisma.js";

const OPEN_STATUSES = ["REQUESTED", "ISSUED"];

// Validate due date
const validDueDate = (value) => {
  const date = new Date(value);

  return !Number.isNaN(date.getTime()) && date > new Date()
    ? date
    : null;
};

// Retry transaction if a serialization conflict occurs
const runSerializable = async (operation) => {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await prisma.$transaction(operation, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (error) {
      if (error.code !== "P2034" || attempt === 3) {
        throw error;
      }
    }
  }
};

// Lock item row to prevent simultaneous issue operations
const lockItem = async (tx, itemId) => {
  const rows = await tx.$queryRaw`
    SELECT "id"
    FROM "Item"
    WHERE "id" = ${itemId}
    FOR UPDATE
  `;

  return rows.length > 0;
};

// Helper for consistent error responses
const sendLoanError = (res, error, errorMap, fallbackMessage) => {
  const mappedError = errorMap[error.message];

  if (mappedError) {
    const [status, message] = mappedError;

    return res.status(status).json({
      success: false,
      message,
    });
  }

  console.error(fallbackMessage, error);

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
  });
};

// MEMBER: REQUEST AN ITEM
export const requestLoan = async (req, res) => {
  try {
    const { itemId } = req.body;

    if (!itemId) {
      return res.status(400).json({
        success: false,
        message: "Item ID is required",
      });
    }

    if (req.user.role !== "MEMBER") {
      return res.status(403).json({
        success: false,
        message: "Only members can request items",
      });
    }

    const loan = await runSerializable(async (tx) => {
      const itemLocked = await lockItem(tx, itemId);

      if (!itemLocked) {
        throw new Error("ITEM_NOT_FOUND");
      }

      const item = await tx.item.findUnique({
        where: { id: itemId },
      });

      if (item.archived) {
        throw new Error("ITEM_NOT_AVAILABLE");
      }

      // Prevent another open loan for the same item
      const existingOpenLoan = await tx.loan.findFirst({
        where: {
          itemId,
          status: { in: OPEN_STATUSES },
        },
      });

      if (existingOpenLoan) {
        throw new Error("ITEM_ALREADY_OUT");
      }

      const created = await tx.loan.create({
        data: {
          itemId,
          borrowerId: req.user.id,
          status: "REQUESTED",
        },
      });

      await tx.loanEvent.create({
        data: {
          loanId: created.id,
          actorId: req.user.id,
          eventType: "REQUESTED",
          note: "Item requested by member",
        },
      });

      return created;
    });

    return res.status(201).json({
      success: true,
      message: "Item requested successfully",
      data: loan,
    });
  } catch (error) {
    return sendLoanError(
      res,
      error,
      {
        ITEM_NOT_FOUND: [404, "Catalogue item not found"],
        ITEM_NOT_AVAILABLE: [409, "Archived items cannot be requested"],
        ITEM_ALREADY_OUT: [
          409,
          "This item already has an open loan or request",
        ],
      },
      "Failed to request item"
    );
  }
};

// LIBRARIAN: ISSUE AN EXISTING REQUEST
export const issueLoan = async (req, res) => {
  try {
    const { dueDate, note } = req.body;
    const parsedDueDate = validDueDate(dueDate);

    if (!parsedDueDate) {
      return res.status(400).json({
        success: false,
        message: "A valid future due date is required",
      });
    }

    const loan = await runSerializable(async (tx) => {
      const initialLoan = await tx.loan.findUnique({
        where: { id: req.params.id },
      });

      if (!initialLoan) {
        throw new Error("LOAN_NOT_FOUND");
      }

      const itemLocked = await lockItem(tx, initialLoan.itemId);

      if (!itemLocked) {
        throw new Error("ITEM_NOT_FOUND");
      }

      const currentLoan = await tx.loan.findUnique({
        where: { id: req.params.id },
      });

      if (currentLoan.status !== "REQUESTED") {
        throw new Error("INVALID_TRANSITION");
      }

      const item = await tx.item.findUnique({
        where: { id: currentLoan.itemId },
      });

      if (!item || item.archived) {
        throw new Error("ITEM_NOT_AVAILABLE");
      }

      const otherOpenLoan = await tx.loan.findFirst({
        where: {
          itemId: currentLoan.itemId,
          id: { not: currentLoan.id },
          status: { in: OPEN_STATUSES },
        },
      });

      if (otherOpenLoan) {
        throw new Error("ITEM_ALREADY_OUT");
      }

      const updated = await tx.loan.update({
        where: { id: currentLoan.id },
        data: {
          status: "ISSUED",
          issuedAt: new Date(),
          dueDate: parsedDueDate,
          issuedById: req.user.id,
        },
      });

      await tx.loanEvent.create({
        data: {
          loanId: updated.id,
          actorId: req.user.id,
          eventType: "ISSUED",
          note: note?.trim() || "Item issued by librarian",
        },
      });

      return updated;
    });

    return res.json({
      success: true,
      message: "Item issued successfully",
      data: loan,
    });
  } catch (error) {
    return sendLoanError(
      res,
      error,
      {
        LOAN_NOT_FOUND: [404, "Loan not found"],
        ITEM_NOT_FOUND: [404, "Catalogue item not found"],
        INVALID_TRANSITION: [
          409,
          "Only requested loans can be issued",
        ],
        ITEM_NOT_AVAILABLE: [409, "Archived items cannot be issued"],
        ITEM_ALREADY_OUT: [
          409,
          "This item already has another open loan",
        ],
      },
      "Could not issue item. Please retry."
    );
  }
};

// LIBRARIAN: DIRECTLY ISSUE AN ITEM TO A MEMBER
export const directIssueLoan = async (req, res) => {
  try {
    const { itemId, borrowerId, dueDate, note } = req.body;
    const parsedDueDate = validDueDate(dueDate);

    if (!itemId || !borrowerId || !parsedDueDate) {
      return res.status(400).json({
        success: false,
        message: "Item, borrower and valid future due date are required",
      });
    }

    const loan = await runSerializable(async (tx) => {
      const itemLocked = await lockItem(tx, itemId);

      if (!itemLocked) {
        throw new Error("ITEM_NOT_FOUND");
      }

      const item = await tx.item.findUnique({
        where: { id: itemId },
      });

      if (item.archived) {
        throw new Error("ITEM_NOT_AVAILABLE");
      }

      const borrower = await tx.user.findUnique({
        where: { id: borrowerId },
      });

      if (!borrower || borrower.role !== "MEMBER") {
        throw new Error("INVALID_BORROWER");
      }

      const openLoan = await tx.loan.findFirst({
        where: {
          itemId,
          status: { in: OPEN_STATUSES },
        },
      });

      if (openLoan) {
        throw new Error("ITEM_ALREADY_OUT");
      }

      const created = await tx.loan.create({
        data: {
          itemId,
          borrowerId,
          issuedById: req.user.id,
          status: "ISSUED",
          issuedAt: new Date(),
          dueDate: parsedDueDate,
        },
      });

      // Record both events for direct issue
      await tx.loanEvent.createMany({
        data: [
          {
            loanId: created.id,
            actorId: req.user.id,
            eventType: "REQUESTED",
            note: "Loan created directly by librarian",
          },
          {
            loanId: created.id,
            actorId: req.user.id,
            eventType: "ISSUED",
            note: note?.trim() || "Item directly issued by librarian",
          },
        ],
      });

      return created;
    });

    return res.status(201).json({
      success: true,
      message: "Item directly issued successfully",
      data: loan,
    });
  } catch (error) {
    return sendLoanError(
      res,
      error,
      {
        ITEM_NOT_FOUND: [404, "Catalogue item not found"],
        ITEM_NOT_AVAILABLE: [409, "Archived items cannot be issued"],
        INVALID_BORROWER: [
          400,
          "Borrower must be a registered member",
        ],
        ITEM_ALREADY_OUT: [
          409,
          "This item already has an open loan",
        ],
      },
      "Could not issue item. Please retry."
    );
  }
};

// LIBRARIAN: PROCESS RETURN
export const returnLoan = async (req, res) => {
  try {
    const loan = await prisma.$transaction(async (tx) => {
      const current = await tx.loan.findUnique({
        where: { id: req.params.id },
      });

      if (!current) {
        throw new Error("LOAN_NOT_FOUND");
      }

      if (current.status !== "ISSUED") {
        throw new Error("INVALID_TRANSITION");
      }

      // Conditional update prevents simultaneous transitions
      const result = await tx.loan.updateMany({
        where: {
          id: current.id,
          status: "ISSUED",
        },
        data: {
          status: "RETURNED",
          returnedAt: new Date(),
        },
      });

      if (result.count !== 1) {
        throw new Error("INVALID_TRANSITION");
      }

      const updated = await tx.loan.findUnique({
        where: { id: current.id },
      });

      await tx.loanEvent.create({
        data: {
          loanId: updated.id,
          actorId: req.user.id,
          eventType: "RETURNED",
          note: req.body.note?.trim() || "Item returned",
        },
      });

      return updated;
    });

    return res.json({
      success: true,
      message: "Item returned successfully",
      data: loan,
    });
  } catch (error) {
    return sendLoanError(
      res,
      error,
      {
        LOAN_NOT_FOUND: [404, "Loan not found"],
        INVALID_TRANSITION: [
          409,
          "Only issued items can be returned",
        ],
      },
      "Failed to process return"
    );
  }
};

// LIBRARIAN: MARK AN ISSUED ITEM AS LOST
export const markLoanLost = async (req, res) => {
  try {
    const loan = await prisma.$transaction(async (tx) => {
      const current = await tx.loan.findUnique({
        where: { id: req.params.id },
      });

      if (!current) {
        throw new Error("LOAN_NOT_FOUND");
      }

      if (current.status !== "ISSUED") {
        throw new Error("INVALID_TRANSITION");
      }

      // Conditional update prevents simultaneous transitions
      const result = await tx.loan.updateMany({
        where: {
          id: current.id,
          status: "ISSUED",
        },
        data: {
          status: "LOST",
          lostAt: new Date(),
        },
      });

      if (result.count !== 1) {
        throw new Error("INVALID_TRANSITION");
      }

      const updated = await tx.loan.findUnique({
        where: { id: current.id },
      });

      await tx.loanEvent.create({
        data: {
          loanId: updated.id,
          actorId: req.user.id,
          eventType: "LOST",
          note: req.body.note?.trim() || "Item marked as lost",
        },
      });

      return updated;
    });

    return res.json({
      success: true,
      message: "Item marked as lost",
      data: loan,
    });
  } catch (error) {
    return sendLoanError(
      res,
      error,
      {
        LOAN_NOT_FOUND: [404, "Loan not found"],
        INVALID_TRANSITION: [
          409,
          "Only issued items can be marked as lost",
        ],
      },
      "Failed to mark item as lost"
    );
  }
};

// MEMBER: VIEW OWN LOANS
export const getMyLoans = async (req, res) => {
  try {
    const loans = await prisma.loan.findMany({
      where: {
        borrowerId: req.user.id,
      },
      include: {
        item: {
          select: {
            id: true,
            title: true,
            category: true,
            code: true,
          },
        },
        events: {
          include: {
            actor: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: {
            createdAt: "asc",
          },
        },
      },
      orderBy: {
        requestedAt: "desc",
      },
    });

    return res.json({
      success: true,
      data: loans,
    });
  } catch (error) {
    console.error("Get my loans error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch your loans",
    });
  }
};


export const getAllLoans = async (req, res) => {
  try {
    const {
      search = "",
      status = "",
      itemId = "",
      borrowerId = "",
      sortBy = "requestedAt",
      order = "desc",
      page = "1",
      limit = "10",
    } = req.query;

    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(
      100,
      Math.max(1, parseInt(limit, 10) || 10)
    );

    const allowedSortFields = [
      "dueDate",
      "requestedAt",
      "status",
    ];

    const safeSortBy = allowedSortFields.includes(sortBy)
      ? sortBy
      : "requestedAt";

    const safeOrder = order === "asc" ? "asc" : "desc";

    const where = {};

    if (itemId) where.itemId = itemId;
    if (borrowerId) where.borrowerId = borrowerId;

    // Overdue is calculated, not stored as a database status.
    if (status === "OVERDUE") {
      where.status = "ISSUED";
      where.dueDate = { lt: new Date() };
    } else if (
      status &&
      ["REQUESTED", "ISSUED", "RETURNED", "LOST"].includes(status)
    ) {
      where.status = status;
    } else if (status) {
      return res.status(400).json({
        message: "Invalid loan status filter",
      });
    }

    if (search.trim()) {
      where.OR = [
        {
          item: {
            title: {
              contains: search.trim(),
              mode: "insensitive",
            },
          },
        },
        {
          borrower: {
            OR: [
              {
                name: {
                  contains: search.trim(),
                  mode: "insensitive",
                },
              },
              {
                email: {
                  contains: search.trim(),
                  mode: "insensitive",
                },
              },
            ],
          },
        },
      ];
    }

    const [loans, total] = await prisma.$transaction([
      prisma.loan.findMany({
        where,
        include: {
          item: true,
          borrower: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          issuedBy: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          events: {
            include: {
              actor: {
                select: {
                  id: true,
                  name: true,
                  role: true,
                },
              },
            },
            orderBy: {
              createdAt: "asc",
            },
          },
        },
        orderBy: {
          [safeSortBy]: safeOrder,
        },
        skip: (pageNumber - 1) * pageSize,
        take: pageSize,
      }),

      prisma.loan.count({ where }),
    ]);

    const now = new Date();

    const results = loans.map((loan) => ({
      ...loan,
      isOverdue:
        loan.status === "ISSUED" &&
        loan.dueDate &&
        new Date(loan.dueDate) < now,
    }));

    return res.status(200).json({
      loans: results,
      pagination: {
        total,
        page: pageNumber,
        limit: pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.error("Get all loans error:", error);
    return res.status(500).json({
      message: "Failed to fetch loans",
    });
  }
};


export const bulkReturnLoans = async (req, res) => {
  try {
    const { loanIds, note } = req.body;

    if (!Array.isArray(loanIds) || loanIds.length === 0) {
      return res.status(400).json({
        message: "Please provide an array of loan IDs.",
      });
    }

    if (loanIds.length > 100) {
      return res.status(400).json({
        message: "You can return a maximum of 100 loans at once.",
      });
    }

    if (!loanIds.every((id) => typeof id === "string" && id.trim())) {
      return res.status(400).json({
        message: "Every loan ID must be a valid string.",
      });
    }

    const results = [];

    for (const rawId of loanIds) {
      const loanId = rawId.trim();

      try {
        const result = await prisma.$transaction(async (tx) => {
          const update = await tx.loan.updateMany({
            where: {
              id: loanId,
              status: "ISSUED",
            },
            data: {
              status: "RETURNED",
              returnedAt: new Date(),
            },
          });

          if (update.count !== 1) {
            const existingLoan = await tx.loan.findUnique({
              where: { id: loanId },
              select: { status: true },
            });

            return {
              loanId,
              success: false,
              error: existingLoan
                ? `Loan cannot be returned because its status is ${existingLoan.status}.`
                : "Loan not found.",
            };
          }

          await tx.loanEvent.create({
            data: {
              loanId,
              actorId: req.user.id,
              eventType: "RETURNED",
              note: typeof note === "string" ? note.trim() || null : null,
            },
          });

          return {
            loanId,
            success: true,
            message: "Loan returned successfully.",
          };
        });

        results.push(result);
      } catch (error) {
        console.error(`Bulk return failed for loan ${loanId}:`, error);

        results.push({
          loanId,
          success: false,
          error: "An unexpected error occurred while returning this loan.",
        });
      }
    }

    const successful = results.filter((result) => result.success).length;
    const failed = results.length - successful;

    return res.status(200).json({
      message: "Bulk return operation completed.",
      summary: {
        total: results.length,
        successful,
        failed,
      },
      results,
    });
  } catch (error) {
    console.error("Bulk return error:", error);

    return res.status(500).json({
      message: "Failed to process bulk returns.",
    });
  }
};


export const exportIssuedLoansCSV = async (req, res) => {
  try {
    const loans = await prisma.loan.findMany({
      where: {
        status: "ISSUED",
      },
      include: {
        item: {
          select: {
            title: true,
            category: true,
            code: true,
          },
        },
        borrower: {
          select: {
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        dueDate: "asc",
      },
    });

    const escapeCSV = (value) => {
      const text = value == null ? "" : String(value);
      return `"${text.replace(/"/g, '""')}"`;
    };

    const headers = [
      "Loan ID",
      "Asset Title",
      "Category",
      "Asset Code",
      "Borrower Name",
      "Borrower Email",
      "Issued Date",
      "Due Date",
      "Loan Status",
      "Overdue",
    ];

    const rows = loans.map((loan) => {
      const now = new Date();
      const isOverdue =
        loan.dueDate && new Date(loan.dueDate) < now;

      return [
        loan.id,
        loan.item.title,
        loan.item.category,
        loan.item.code,
        loan.borrower.name,
        loan.borrower.email,
        loan.issuedAt
          ? new Date(loan.issuedAt).toISOString()
          : "",
        loan.dueDate
          ? new Date(loan.dueDate).toISOString()
          : "",
        loan.status,
        isOverdue ? "Yes" : "No",
      ];
    });

    const csv = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\r\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="issued-assets.csv"'
    );

    return res.status(200).send("\uFEFF" + csv);
  } catch (error) {
    console.error("CSV export error:", error);

    return res.status(500).json({
      message: "Failed to export issued loans.",
    });
  }
};
