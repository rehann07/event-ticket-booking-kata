import { Router, type Request, type Response } from "express";
import { EventService } from "../services/eventService.js";
import { BookingService } from "../services/bookingService.js";
import { requireAdmin, requireAuth, type AuthenticatedRequest } from "../middleware/requireAuth.js";
import { sendServiceError } from "./httpError.js";

const router = Router();
const eventService = new EventService();
const bookingService = new BookingService();

function parsePositiveId(raw: unknown): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("Invalid event ID");
  }
  return id;
}

router.get("/", async (_req: Request, res: Response) => {
  try {
    const events = await eventService.listUpcomingEvents();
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

    const criteria: Parameters<EventService["searchEvents"]>[0] = {};
    if (q !== undefined) criteria.q = q;
    if (name !== undefined) criteria.name = name;
    if (venue !== undefined) criteria.venue = venue;
    if (category !== undefined) criteria.category = category;
    if (minPrice !== undefined) criteria.minPrice = minPrice;
    if (maxPrice !== undefined) criteria.maxPrice = maxPrice;
    if (from !== undefined) criteria.from = from;
    if (to !== undefined) criteria.to = to;

    const results = await eventService.searchEvents(criteria);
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
    const id = parsePositiveId(req.params.id);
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
    const id = parsePositiveId(req.params.id);
    await eventService.deleteEvent(id);
    return res.status(200).json({ deleted: true, id });
  } catch (err) {
    return sendServiceError(res, err, "Failed to delete event");
  }
});

router.post("/:id/book", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const eventId = parsePositiveId(req.params.id);
    const userId = Number(req.authUser?.sub);

    const booking = await bookingService.bookTickets({
      userId,
      eventId,
      tickets: Number(req.body.tickets),
    });

    return res.status(201).json(booking);
  } catch (err) {
    return sendServiceError(res, err, "Failed to book tickets");
  }
});

router.post("/:id/add-seats", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const eventId = parsePositiveId(req.params.id);
    const seats = Number(req.body.seats);
    const updatedEvent = await eventService.addSeats(eventId, seats);
    return res.status(200).json(updatedEvent);
  } catch (err) {
    return sendServiceError(res, err, "Failed to add seats");
  }
});

export default router;
