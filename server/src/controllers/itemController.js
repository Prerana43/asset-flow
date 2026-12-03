
import { parse } from "csv-parse/sync";
import prisma from "../config/prisma.js";

// Check whether a librarian can access an item.
// Unassigned items are visible to every librarian.
const canAccessItem = (item, userId) => {
  return (
    item.custodians.length === 0 ||
    item.custodians.some((custodian) => custodian.userId === userId)
  );
};

// GET ALL ITEMS
export const getItems = async (req, res) => {
  try {
    const {
      search = "",
      category,
      archived = "false",
      page = "1",
      limit = "10",
    } = req.query;

    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));

    const conditions = [];

    if (search.trim()) {
      conditions.push({
        OR: [
          { title: { contains: search.trim(), mode: "insensitive" } },
          { code: { contains: search.trim(), mode: "insensitive" } },
          { category: { contains: search.trim(), mode: "insensitive" } },
        ],
      });
    }

    if (category) {
      conditions.push({ category });
    }

    // Librarians see unassigned items and items assigned to them.
    if (req.user.role === "LIBRARIAN") {
      conditions.push({
        OR: [
          { custodians: { some: { userId: req.user.id } } },
          { custodians: { none: {} } },
        ],
      });
    }

    const where = {
      // Members can only see active items.
      archived:
        req.user.role === "LIBRARIAN"
          ? archived === "true"
          : false,
      ...(conditions.length > 0 ? { AND: conditions } : {}),
    };

    const [items, total] = await prisma.$transaction([
      prisma.item.findMany({
        where,
        include: {
          custodians: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (currentPage - 1) * pageSize,
        take: pageSize,
      }),
      prisma.item.count({ where }),
    ]);

    res.json({
      success: true,
      data: items,
      pagination: {
        total,
        page: currentPage,
        limit: pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.error("Get items error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch catalogue items",
    });
  }
};

// GET SINGLE ITEM
export const getItemById = async (req, res) => {
  try {
    const item = await prisma.item.findUnique({
      where: { id: req.params.id },
      include: {
        custodians: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        loans: {
          include: {
            borrower: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            events: {
              orderBy: { createdAt: "asc" },
            },
          },
          orderBy: { requestedAt: "desc" },
        },
      },
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Catalogue item not found",
      });
    }

    if (req.user.role === "MEMBER" && item.archived) {
      return res.status(404).json({
        success: false,
        message: "Catalogue item not found",
      });
    }

    if (
      req.user.role === "LIBRARIAN" &&
      !canAccessItem(item, req.user.id)
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access this item",
      });
    }

    res.json({
      success: true,
      data: item,
    });
  } catch (error) {
    console.error("Get item error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch catalogue item",
    });
  }
};

// GET ALL LIBRARIANS
export const getLibrarians = async (req, res) => {
  try {
    const librarians = await prisma.user.findMany({
      where: { role: "LIBRARIAN" },
      select: {
        id: true,
        name: true,
        email: true,
      },
      orderBy: { name: "asc" },
    });

    res.json({
      success: true,
      data: librarians,
    });
  } catch (error) {
    console.error("Get librarians error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch librarians",
    });
  }
};

// CREATE ITEM
export const createItem = async (req, res) => {
  try {
    const { title, category, code, description } = req.body;

    if (!title || !category || !code) {
      return res.status(400).json({
        success: false,
        message: "Title, category and code are required",
      });
    }

    const item = await prisma.item.create({
      data: {
        title: title.trim(),
        category: category.trim(),
        code: code.trim(),
        description: description?.trim() || null,
      },
    });

    res.status(201).json({
      success: true,
      message: "Catalogue item created successfully",
      data: item,
    });
  } catch (error) {
    console.error("Create item error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "An item with this code already exists",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to create catalogue item",
    });
  }
};

// UPDATE ITEM
export const updateItem = async (req, res) => {
  try {
    const { title, category, code, description } = req.body;

    const existingItem = await prisma.item.findUnique({
      where: { id: req.params.id },
      include: { custodians: true },
    });

    if (!existingItem) {
      return res.status(404).json({
        success: false,
        message: "Catalogue item not found",
      });
    }

    if (!canAccessItem(existingItem, req.user.id)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this item",
      });
    }

    const item = await prisma.item.update({
      where: { id: req.params.id },
      data: {
        ...(title !== undefined ? { title: title.trim() } : {}),
        ...(category !== undefined ? { category: category.trim() } : {}),
        ...(code !== undefined ? { code: code.trim() } : {}),
        ...(description !== undefined
          ? { description: description?.trim() || null }
          : {}),
      },
    });

    res.json({
      success: true,
      message: "Catalogue item updated successfully",
      data: item,
    });
  } catch (error) {
    console.error("Update item error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "An item with this code already exists",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to update catalogue item",
    });
  }
};

// ARCHIVE ITEM

export const archiveItem = async (req, res) => {
  try {
    const item = await prisma.item.findUnique({
      where: { id: req.params.id },
      include: { custodians: true },
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Catalogue item not found",
      });
    }

    if (!canAccessItem(item, req.user.id)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to archive this item",
      });
    }

    if (item.archived) {
      return res.status(400).json({
        success: false,
        message: "Item is already archived",
      });
    }

    // Check for pending requests or active loans.
    const activeLoan = await prisma.loan.findFirst({
      where: {
        itemId: item.id,
        status: {
          in: ["REQUESTED", "ISSUED"],
        },
      },
    });

    if (activeLoan) {
      return res.status(400).json({
        success: false,
        message:
          "Cannot archive this item because it has a pending request or active loan",
      });
    }

    const updatedItem = await prisma.item.update({
      where: { id: item.id },
      data: { archived: true },
    });

    res.json({
      success: true,
      message: "Catalogue item archived successfully",
      data: updatedItem,
    });
  } catch (error) {
    console.error("Archive item error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to archive catalogue item",
    });
  }
};

// RESTORE ITEM

export const restoreItem = async (req, res) => {
  try {
    const item = await prisma.item.findUnique({
      where: { id: req.params.id },
      include: { custodians: true },
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Catalogue item not found",
      });
    }

    if (!canAccessItem(item, req.user.id)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to restore this item",
      });
    }

    if (!item.archived) {
      return res.status(400).json({
        success: false,
        message: "Item is already active",
      });
    }

    const updatedItem = await prisma.item.update({
      where: { id: item.id },
      data: { archived: false },
    });

    res.json({
      success: true,
      message: "Catalogue item restored successfully",
      data: updatedItem,
    });
  } catch (error) {
    console.error("Restore item error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to restore catalogue item",
    });
  }
};


// ASSIGN CUSTODIANS
export const assignCustodians = async (req, res) => {
  try {
    const { librarianIds } = req.body;

    if (
      !Array.isArray(librarianIds) ||
      !librarianIds.every((id) => typeof id === "string") ||
      new Set(librarianIds).size !== librarianIds.length
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid array of unique librarian IDs",
      });
    }

    // The librarian making the change must remain assigned.
    if (!librarianIds.includes(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: "You must remain assigned as a custodian",
      });
    }

    const item = await prisma.item.findUnique({
      where: { id: req.params.id },
      include: { custodians: true },
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Catalogue item not found",
      });
    }

    if (!canAccessItem(item, req.user.id)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to manage this item",
      });
    }

    const librarians = await prisma.user.findMany({
      where: {
        id: { in: librarianIds },
        role: "LIBRARIAN",
      },
      select: { id: true },
    });

    if (librarians.length !== librarianIds.length) {
      return res.status(400).json({
        success: false,
        message: "One or more IDs do not belong to librarians",
      });
    }

    await prisma.$transaction([
      prisma.custodian.deleteMany({
        where: { itemId: item.id },
      }),
      prisma.custodian.createMany({
        data: librarianIds.map((userId) => ({
          itemId: item.id,
          userId,
        })),
      }),
    ]);

    const updatedItem = await prisma.item.findUnique({
      where: { id: item.id },
      include: {
        custodians: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    res.json({
      success: true,
      message: "Custodians assigned successfully",
      data: updatedItem,
    });
  } catch (error) {
    console.error("Assign custodians error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to assign custodians",
    });
  }
};

// BULK CSV IMPORT
export const importItemsCSV = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a CSV file using the file field",
      });
    }

    const records = parse(req.file.buffer, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    const results = {
      imported: 0,
      failed: 0,
      errors: [],
    };

    for (let i = 0; i < records.length; i++) {
      const record = records[i];

      if (!record.title || !record.category || !record.code) {
        results.failed++;
        results.errors.push({
          row: i + 2,
          message: "Title, category and code are required",
        });
        continue;
      }

      try {
        await prisma.item.create({
          data: {
            title: record.title,
            category: record.category,
            code: record.code,
            description: record.description || null,
          },
        });

        results.imported++;
      } catch (error) {
        results.failed++;

        results.errors.push({
          row: i + 2,
          message:
            error.code === "P2002"
              ? "Item code already exists"
              : "Failed to import this row",
        });
      }
    }

    res.json({
      success: true,
      message: "CSV import completed",
      data: results,
    });
  } catch (error) {
    console.error("CSV import error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to process CSV file",
    });
  }
};
