
import "dotenv/config";

import app from "./app";
import { connectDatabase } from "./config/database";

const PORT = Number(process.env.PORT) || 5001;

const startServer = async (): Promise<void> => {
  try {
    // First connect to MongoDB
    await connectDatabase();

    // Start Express server after DB connection
    app.listen(PORT, () => {
      console.log(
        `Server running at http://localhost:${PORT}`
      );
    });

  } catch (error) {
    console.error("Application startup failed:", error);
    process.exit(1);
  }
};

void startServer();