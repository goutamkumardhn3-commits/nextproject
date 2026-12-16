import { createHash } from "node:crypto";
import type { RequestHandler } from "express";

import { SESSION_COOKIE, sessionCookieOptions } from "../lib/session";
import Session from "../models/session.model";

const requireAuth: RequestHandler = async (req, res, next) => {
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
      res.clearCookie(SESSION_COOKIE, sessionCookieOptions);
      res.status(401).json({ message: "Your session has expired." });
      return;
    }

    res.locals.userId = session.user.toString();
    next();
  } catch (error) {
    console.error("Session verification failed:", error);
    res.status(500).json({ message: "Unable to verify your session." });
  }
};

export default requireAuth;
