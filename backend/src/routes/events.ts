import { Router, type Request, type Response } from "express";
import { db } from "../prisma/db.js";
import { EventService } from "../services/eventService.js";
import { requireAdmin, requireAuth } from "../middleware/requireAuth.js";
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

router.get("/search", async (req: Request, res: Response) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q : undefined;
    const name = typeof req.query.name === "string" ? req.query.name : undefined;
    const venue = typeof req.query.venue === "string" ? req.query.venue : undefined;
    const category = typeof req.query.category === "string" ? req.query.category : undefined;
    const minPrice =
      req.query.minPrice !== undefined && req.query.minPrice !== ""
        ? Number(req.query.minPrice)
        : undefined;
    const maxPrice =
      req.query.maxPrice !== undefined && req.query.maxPrice !== ""
        ? Number(req.query.maxPrice)
        : undefined;
    const from =
      typeof req.query.from === "string" && req.query.from !== ""
        ? new Date(req.query.from)
        : undefined;
    const to =
      typeof req.query.to === "string" && req.query.to !== ""
        ? new Date(req.query.to)
        : undefined;

    const results = await eventService.searchEvents({
      q,
      name,
      venue,
      category,
      minPrice,
      maxPrice,
      from,
      to,
    });
    return res.status(200).json(results);
  } catch (err) {
    return sendServiceError(res, err, "Failed to search events");
  }
});

router.post("/", requireAuth, requireAdmin, async (req: Request, res: Response) => {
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

router.put("/:id", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const patch: Record<string, unknown> = {};
    if (req.body.eventCode !== undefined) patch.eventCode = req.body.eventCode;
    if (req.body.name !== undefined) patch.name = req.body.name;
    if (req.body.venue !== undefined) patch.venue = req.body.venue;
    if (req.body.category !== undefined) patch.category = req.body.category;
    if (req.body.startsAt !== undefined) patch.startsAt = new Date(req.body.startsAt);
    if (req.body.ticketPrice !== undefined) patch.ticketPrice = Number(req.body.ticketPrice);
    if (req.body.seatsAvailable !== undefined) patch.seatsAvailable = Number(req.body.seatsAvailable);

    const updated = await eventService.updateEvent(id, patch);
    return res.status(200).json(updated);
  } catch (err) {
    return sendServiceError(res, err, "Failed to update event");
  }
});

router.delete("/:id", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    await eventService.deleteEvent(id);
    return res.status(200).json({ deleted: true, id });
  } catch (err) {
    return sendServiceError(res, err, "Failed to delete event");
  }
});

export default router;