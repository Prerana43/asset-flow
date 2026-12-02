
import "dotenv/config";
import bcrypt from "bcryptjs";
import prisma from "../src/config/prisma.js";

const createLibrarian = async () => {
  try {
    const name = process.env.LIBRARIAN_NAME;
    const email = process.env.LIBRARIAN_EMAIL?.toLowerCase();
    const password = process.env.LIBRARIAN_PASSWORD;

    if (!name || !email || !password) {
      throw new Error(
        "Please configure LIBRARIAN_NAME, LIBRARIAN_EMAIL and LIBRARIAN_PASSWORD in .env"
      );
    }

    if (password.length < 8) {
      throw new Error("Librarian password must be at least 8 characters.");
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      console.log("An account with this email already exists.");
      console.log("No changes were made.");
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const librarian = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: "LIBRARIAN",
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    console.log("Librarian account created successfully:");
    console.log(librarian);
  } catch (error) {
    console.error("Librarian creation failed:", error.message);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

createLibrarian();
