import { Router, type Request, type Response } from "express";
import { db } from "../prisma/db.js";
import { BookingService } from "../services/bookingService.js";
import { sendServiceError } from "./httpError.js";

const router = Router();
const bookingService = new BookingService();

router.get("/", async (req: Request, res: Response) => {
  try {
    if (req.query.userId !== undefined) {
      const userId = Number(req.query.userId);
      const bookings = await db.orm.Booking
        .where({ userId })
        .all();
      return res.status(200).json(bookings);
    }

    const bookings = await db.orm.Booking.all();
    return res.status(200).json(bookings);
  } catch (err) {
    return sendServiceError(res, err, "Failed to fetch bookings");
  }
});

router.post("/", async (req: Request, res: Response) => {
  try {
    const booking = await bookingService.bookTickets({
      userId: Number(req.body.userId),
      eventId: Number(req.body.eventId),
      tickets: Number(req.body.tickets),
    });

    return res.status(201).json(booking);
  } catch (err) {
    return sendServiceError(res, err, "Failed to create booking");
  }
});

router.post("/:id/cancel", async (req: Request, res: Response) => {
  try {
    const bookingId = Number(req.params.id);
    const userId = Number(req.body.userId);

    const cancelled = await bookingService.cancelBooking(bookingId, userId);
    return res.status(200).json(cancelled);
  } catch (err) {
    return sendServiceError(res, err, "Failed to cancel booking");
  }
});

export default router;
