
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import authRouter from "./routes/auth.routes";
import recordRouter from "./routes/record.routes";

const app = express();

// Security headers
app.use(helmet());

// Disable Express identification header
app.disable("x-powered-by");

// CORS configuration
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  })
);

// Parse JSON request body
app.use(express.json({ limit: "10kb" }));

// Parse incoming cookies
app.use(cookieParser());

app.use("/api/auth", authRouter);
app.use("/api/records", recordRouter);

// Health check API
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Authentication API is running",
    timestamp: new Date().toISOString(),
  });
});

export default app;