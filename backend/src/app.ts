import express from "express";
import eventsRouter from "./routes/events.js";
import bookingsRouter from "./routes/bookings.js";

export const app = express();

app.use(express.json());
app.use("/api/events", eventsRouter);
app.use("/api/bookings", bookingsRouter);
