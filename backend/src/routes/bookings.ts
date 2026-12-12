import { Router, type Request, type Response } from "express";
import { BookingService } from "../services/bookingService.js";

const router = Router();
const bookingService = new BookingService();

router.post("/", async (req: Request, res: Response) => {
  try {
    const booking = await bookingService.bookTickets({
      userId: Number(req.body.userId),
      eventId: Number(req.body.eventId),
      tickets: Number(req.body.tickets),
    });

    return res.status(201).json(booking);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create booking";
    return res.status(400).json({ error: message });
  }
});

router.post("/:id/cancel", async (req: Request, res: Response) => {
  try {
    const bookingId = Number(req.params.id);
    const userId = Number(req.body.userId);

    const cancelled = await bookingService.cancelBooking(bookingId, userId);
    return res.status(200).json(cancelled);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to cancel booking";
    if (/not found/i.test(message)) {
      return res.status(404).json({ error: message });
    }
    if (/only the user who made/i.test(message)) {
      return res.status(403).json({ error: message });
    }
    return res.status(400).json({ error: message });
  }
});

export default router;
