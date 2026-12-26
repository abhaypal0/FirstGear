import express from "express";
import cors from "cors";
import passport from "passport";
import router from "./routes/auth.routes.js";

const app = express();

app.use(express.json());
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  credentials: true,
}));
app.use(passport.initialize());

app.use("/api/auth", router);

export default app;
