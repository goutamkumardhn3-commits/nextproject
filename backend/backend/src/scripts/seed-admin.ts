import "dotenv/config";

import { randomBytes, scrypt as scryptCallback } from "node:crypto";
import mongoose from "mongoose";

import { connectDatabase } from "../config/database";
import User from "../models/user.model";

const hashPassword = (password: string, salt: string): Promise<string> =>
  new Promise((resolve, reject) => {
    scryptCallback(password, salt, 64, (error, derivedKey) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(`scrypt$${salt}$${derivedKey.toString("hex")}`);
    });
  });

const seedAdmin = async (): Promise<void> => {
  const email = (process.env.ADMIN_EMAIL || "admin@company.com")
    .trim()
    .toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("ADMIN_EMAIL must be a valid email address");
  }

  if (!password || password.length < 12) {
    throw new Error("Set ADMIN_PASSWORD to a password at least 12 characters long");
  }

  await connectDatabase();
  await User.init();

  const existingUser = await User.findOne({ email }).select({ _id: 1 }).lean();
  if (existingUser) {
    console.log(`Account ${email} already exists; its password was not changed.`);
    return;
  }

  const passwordHash = await hashPassword(password, randomBytes(16).toString("hex"));

  await User.create({
    email,
    passwordHash,
    role: "admin",
  });

  console.log(`Created admin account ${email}.`);
};

void seedAdmin()
  .catch((error: unknown) => {
    console.error("Admin account creation failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
