import "dotenv/config";
import app from "./src/app.js";
import { connectDB } from "./src/database/database.js";

const port = Number(process.env.PORT) || 5000;

try {
  await connectDB();
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
} catch (error) {
  console.error("Server startup failed:", error.message);
  process.exit(1);
}
