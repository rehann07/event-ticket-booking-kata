import express from "express";
import eventsRouter from "./routes/events.js";

export const app = express();

app.use(express.json());
app.use("/api/events", eventsRouter);
