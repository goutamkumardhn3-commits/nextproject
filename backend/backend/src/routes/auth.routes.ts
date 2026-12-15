import { createHash, randomBytes } from "node:crypto";
import { Router } from "express";
import { z } from "zod";

import User from "../models/user.model";
import Session from "../models/session.model";
import { verifyPassword } from "../lib/password";

const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(8).max(128),
  rememberMe: z.boolean().default(false),
});

const SESSION_COOKIE = "enterprise_session";
const SESSION_DURATION = 8 * 60 * 60 * 1000;
const REMEMBERED_SESSION_DURATION = 30 * 24 * 60 * 60 * 1000;

const authRouter = Router();
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

authRouter.post("/login", async (req, res) => {
  const result = loginSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ message: "Please enter a valid email and password." });
    return;
  }

  try {
    const user = await User.findOne({ email: result.data.email }).select(
      "+passwordHash email role"
    );
    const passwordMatches = await verifyPassword(
      result.data.password,
      user?.passwordHash ?? ""
    );

    if (!user || !passwordMatches) {
      res.status(401).json({ message: "Invalid email or password." });
      return;
    }

    const duration = result.data.rememberMe
      ? REMEMBERED_SESSION_DURATION
      : SESSION_DURATION;
    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + duration);

    await Session.create({
      user: user._id,
      tokenHash: createHash("sha256").update(token).digest("hex"),
      expiresAt,
    });

    res.cookie(SESSION_COOKIE, token, {
      ...cookieOptions,
      ...(result.data.rememberMe ? { maxAge: duration } : {}),
    });

    res.status(200).json({
      message: "Signed in successfully.",
      user: { email: user.email, role: user.role },
    });
  } catch (error) {
    console.error("Login failed:", error);
    res.status(500).json({ message: "Unable to sign in right now." });
  }
});

authRouter.get("/me", async (req, res) => {
  const token = req.cookies[SESSION_COOKIE];
  if (!token) {
    res.status(401).json({ message: "You are not signed in." });
    return;
  }

  try {
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const session = await Session.findOne({
      tokenHash,
      expiresAt: { $gt: new Date() },
    })
      .select("user")
      .lean();

    if (!session) {
      res.clearCookie(SESSION_COOKIE, cookieOptions);
      res.status(401).json({ message: "Your session has expired." });
      return;
    }

    const user = await User.findById(session.user).select("email role").lean();
    if (!user) {
      await Session.deleteOne({ _id: session._id });
      res.clearCookie(SESSION_COOKIE, cookieOptions);
      res.status(401).json({ message: "Your session is no longer valid." });
      return;
    }

    res.status(200).json({ user: { email: user.email, role: user.role } });
  } catch (error) {
    console.error("Session lookup failed:", error);
    res.status(500).json({ message: "Unable to load your account." });
  }
});

authRouter.post("/logout", async (req, res) => {
  const token = req.cookies[SESSION_COOKIE];

  try {
    if (token) {
      const tokenHash = createHash("sha256").update(token).digest("hex");
      await Session.deleteOne({ tokenHash });
    }

    res.clearCookie(SESSION_COOKIE, cookieOptions);
    res.status(200).json({ message: "Signed out successfully." });
  } catch (error) {
    console.error("Logout failed:", error);
    res.status(500).json({ message: "Unable to sign out right now." });
  }
});

export default authRouter;
