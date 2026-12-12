import { Router, type Request, type Response } from "express";
import { EventService } from "../services/eventService.js";

const router = Router();
const eventService = new EventService();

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
    const message = err instanceof Error ? err.message : "Failed to create event";
    if (/event code already exists/i.test(message)) {
      return res.status(409).json({ error: message });
    }
    return res.status(400).json({ error: message });
  }
});

export default router;
