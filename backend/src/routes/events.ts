import { Router, type Request, type Response } from "express";
import { db } from "../prisma/db.js";
import { EventService } from "../services/eventService.js";
import { sendServiceError } from "./httpError.js";

const router = Router();
const eventService = new EventService();

router.get("/", async (_req: Request, res: Response) => {
  try {
    const events = await db.orm.Event.all();
    return res.status(200).json(events);
  } catch (err) {
    return sendServiceError(res, err, "Failed to fetch events");
  }
});

router.post("/", async (req: Request, res: Response) => {
  try {
    const created = await eventService.createEvent({
      eventCode: req.body.eventCode,
      name: req.body.name,
      venue: req.body.venue,
      category: req.body.category,
      startsAt: new Date(req.body.startsAt),
      ticketPrice: Number(req.body.ticketPrice),
      seatsAvailable: Number(req.body.seatsAvailable),
    });

    return res.status(201).json(created);
  } catch (err) {
    return sendServiceError(res, err, "Failed to create event");
  }
});

export default router;
