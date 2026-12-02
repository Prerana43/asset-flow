
import prisma from "../config/prisma.js";
import { parse } from "csv-parse/sync";

// GET ALL CATALOGUE ITEMS
export const getItems = async (req, res) => {
  try {
    const {
      search = "",
      category,
      page = "1",
      limit = "10",
    } = req.query;

    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(
      50,
      Math.max(1, parseInt(limit, 10) || 10)
    );

    const where = {
      archived: false,
      ...(category ? { category } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" } },
              { code: { contains: search, mode: "insensitive" } },
              { category: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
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

// GET SINGLE ITEM WITH COMPLETE LOAN HISTORY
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
              include: {
                actor: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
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

    res.json({ success: true, data: item });
  } catch (error) {
    console.error("Get item error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch item details",
    });
  }
};

// CREATE ITEM
export const createItem = async (req, res) => {
  try {
    const { title, category, code, description } = req.body;

    if (!title?.trim() || !category?.trim() || !code?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Title, category and identifying code are required",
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
    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "An item with this identifying code already exists",
      });
    }

    console.error("Create item error:", error);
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

    if (
      title !== undefined && !title.trim() ||
      category !== undefined && !category.trim() ||
      code !== undefined && !code.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Title, category and code cannot be empty",
      });
    }

    const data = {};

    if (title !== undefined) data.title = title.trim();
    if (category !== undefined) data.category = category.trim();
    if (code !== undefined) data.code = code.trim();
    if (description !== undefined) {
      data.description = description?.trim() || null;
    }

    const item = await prisma.item.update({
      where: { id: req.params.id },
      data,
    });

    res.json({
      success: true,
      message: "Item updated successfully",
      data: item,
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: "Catalogue item not found",
      });
    }

    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "This identifying code is already in use",
      });
    }

    console.error("Update item error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update item",
    });
  }
};

// ARCHIVE ITEM
export const archiveItem = async (req, res) => {
  try {
    const item = await prisma.item.update({
      where: { id: req.params.id },
      data: { archived: true },
    });

    res.json({
      success: true,
      message: "Item archived successfully",
      data: item,
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: "Catalogue item not found",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to archive item",
    });
  }
};

// RESTORE ITEM
export const restoreItem = async (req, res) => {
  try {
    const item = await prisma.item.update({
      where: { id: req.params.id },
      data: { archived: false },
    });

    res.json({
      success: true,
      message: "Item restored successfully",
      data: item,
    });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: "Catalogue item not found",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to restore item",
    });
  }
};

// ASSIGN MULTIPLE LIBRARIAN CUSTODIANS
export const assignCustodians = async (req, res) => {
  try {
    const { librarianIds } = req.body;

    if (
      !Array.isArray(librarianIds) ||
      !librarianIds.every(id => typeof id === "string") ||
      new Set(librarianIds).size !== librarianIds.length
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid array of unique librarian IDs",
      });
    }

    const item = await prisma.item.findUnique({
      where: { id: req.params.id },
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Catalogue item not found",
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
        data: librarianIds.map(userId => ({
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


export const importItemsCSV = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: "Please upload a CSV file.",
      });
    }

    const records = parse(req.file.buffer, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      bom: true,
      relax_column_count: false,
    });

    const requiredColumns = ["title", "category", "code"];

    const headers = Object.keys(records[0] || {});

    const missingColumns = requiredColumns.filter(
      (column) => !headers.includes(column)
    );

    if (missingColumns.length > 0) {
      return res.status(400).json({
        message: "CSV is missing required columns.",
        missingColumns,
      });
    }

    const results = [];

    for (let index = 0; index < records.length; index++) {
      const row = records[index];
      const rowNumber = index + 2;

      try {
        const title = row.title?.trim();
        const category = row.category?.trim();
        const code = row.code?.trim();
        const description = row.description?.trim() || null;

        if (!title || !category || !code) {
          throw new Error(
            "Title, category and code are required."
          );
        }

        const existingItem = await prisma.item.findUnique({
          where: { code },
        });

        if (existingItem) {
          throw new Error("An item with this code already exists.");
        }

        const item = await prisma.item.create({
          data: {
            title,
            category,
            code,
            description,
          },
        });

        results.push({
          row: rowNumber,
          success: true,
          item,
        });
      } catch (error) {
        results.push({
          row: rowNumber,
          success: false,
          error: error.message,
        });
      }
    }

    const successful = results.filter(
      (result) => result.success
    ).length;

    const failed = results.length - successful;

    return res.status(200).json({
      message: "CSV import processed.",
      summary: {
        total: results.length,
        successful,
        failed,
      },
      results,
    });
  } catch (error) {
    console.error("CSV import error:", error);

    return res.status(400).json({
      message: "Failed to process CSV file.",
      error: error.message,
    });
  }
};

