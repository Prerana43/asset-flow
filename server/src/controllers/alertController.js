
import prisma from "../config/prisma.js";

// Get overdue alerts for the logged-in librarian
export const getOverdueAlerts = async (req, res) => {
  try {
    const alerts = await prisma.loan.findMany({
      where: {
        status: "ISSUED",
        dueDate: {
          lt: new Date(),
        },
        dismissals: {
          none: {
            librarianId: req.user.id,
          },
        },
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
        borrower: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        dismissals: {
          where: {
            librarianId: req.user.id,
          },
        },
      },
      orderBy: {
        dueDate: "asc",
      },
    });

    return res.status(200).json({
      count: alerts.length,
      alerts,
    });
  } catch (error) {
    console.error("Get overdue alerts error:", error);
    return res.status(500).json({
      message: "Failed to fetch overdue alerts.",
    });
  }
};

// Dismiss an overdue alert for the logged-in librarian
export const dismissOverdueAlert = async (req, res) => {
  try {
    const { id } = req.params;

    const loan = await prisma.loan.findFirst({
      where: {
        id,
        status: "ISSUED",
        dueDate: {
          lt: new Date(),
        },
      },
    });

    if (!loan) {
      return res.status(404).json({
        message: "Overdue loan not found.",
      });
    }

    await prisma.alertDismissal.upsert({
      where: {
        loanId_librarianId: {
          loanId: id,
          librarianId: req.user.id,
        },
      },
      update: {
        dismissedAt: new Date(),
      },
      create: {
        loanId: id,
        librarianId: req.user.id,
      },
    });

    return res.status(200).json({
      message: "Overdue alert dismissed successfully.",
    });
  } catch (error) {
    console.error("Dismiss overdue alert error:", error);
    return res.status(500).json({
      message: "Failed to dismiss overdue alert.",
    });
  }
};
