
import prisma from "../config/prisma.js";

export const getDashboardStats = async (req, res) => {
  try {
    const now = new Date();

    // Calculate Monday 00:00 UTC of the current week.
    const currentWeekStart = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate()
      )
    );

    const day = currentWeekStart.getUTCDay();
    const daysSinceMonday = (day + 6) % 7;

    currentWeekStart.setUTCDate(
      currentWeekStart.getUTCDate() - daysSinceMonday
    );

    // Include the current week and previous seven weeks.
    const eightWeeksAgo = new Date(currentWeekStart);
    eightWeeksAgo.setUTCDate(
      eightWeeksAgo.getUTCDate() - 7 * 7
    );

    // 1. Total active catalogue items
    const totalCatalogueItems = await prisma.item.count({
      where: { archived: false },
    });

    // 2. Currently issued items
    const itemsOut = await prisma.loan.count({
      where: { status: "ISSUED" },
    });

    // 3. Overdue loans
    const overdueLoans = await prisma.loan.count({
      where: {
        status: "ISSUED",
        dueDate: { lt: now },
      },
    });

    // 4. Items returned this week
    const returnedThisWeek = await prisma.loan.count({
      where: {
        status: "RETURNED",
        returnedAt: { gte: currentWeekStart },
      },
    });

    // 5. Loan status breakdown
    const statusGroups = await prisma.loan.groupBy({
      by: ["status"],
      _count: { id: true },
    });

    const statusBreakdown = {
      REQUESTED: 0,
      ISSUED: 0,
      RETURNED: 0,
      LOST: 0,
    };

    statusGroups.forEach((group) => {
      statusBreakdown[group.status] = group._count.id;
    });

    // 6. Fetch returned loans for the last eight weeks
    const returnedLoans = await prisma.loan.findMany({
      where: {
        status: "RETURNED",
        returnedAt: {
          gte: eightWeeksAgo,
          lte: now,
        },
      },
      select: {
        returnedAt: true,
      },
    });

    // Build eight-week return chart
    const weeklyReturns = [];

    for (let i = 0; i < 8; i++) {
      const weekStart = new Date(eightWeeksAgo);

      weekStart.setUTCDate(
        weekStart.getUTCDate() + i * 7
      );

      weeklyReturns.push({
        weekStarting: weekStart.toISOString().slice(0, 10),
        returned: 0,
      });
    }

    returnedLoans.forEach((loan) => {
      if (!loan.returnedAt) return;

      const returnedAt = new Date(loan.returnedAt);

      const weekIndex = Math.floor(
        (returnedAt.getTime() - eightWeeksAgo.getTime()) /
          (7 * 24 * 60 * 60 * 1000)
      );

      if (weekIndex >= 0 && weekIndex < 8) {
        weeklyReturns[weekIndex].returned += 1;
      }
    });

    // 7. Custodian breakdown
    const custodianAssignments =
      await prisma.custodian.findMany({
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

    const custodianMap = new Map();

    custodianAssignments.forEach((assignment) => {
      const user = assignment.user;

      if (!custodianMap.has(user.id)) {
        custodianMap.set(user.id, {
          librarianId: user.id,
          name: user.name,
          email: user.email,
          assignedItems: 0,
        });
      }

      custodianMap.get(user.id).assignedItems += 1;
    });

    const custodianBreakdown = Array.from(
      custodianMap.values()
    );

    // Final response
    return res.status(200).json({
      summary: {
        totalCatalogueItems,
        itemsOut,
        overdueLoans,
        returnedThisWeek,
      },
      statusBreakdown,
      custodianBreakdown,
      weeklyReturns,
    });

  } catch (error) {
    console.error("Dashboard stats error:", error);

    return res.status(500).json({
      message: "Failed to fetch dashboard statistics.",
      error: error.message,
      code: error.code || "UNKNOWN_ERROR",
    });
  }
};
