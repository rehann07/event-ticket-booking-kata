import { Router, type Request, type Response } from "express";
import { db } from "../prisma/db.js";
import { BookingService } from "../services/bookingService.js";
import { AuthService } from "../services/authService.js";
import { requireAuth, type AuthenticatedRequest } from "../middleware/requireAuth.js";
import { sendServiceError } from "./httpError.js";

const router = Router();
const bookingService = new BookingService();
const authService = new AuthService();

function resolveRequestUserId(req: Request): number | null {
  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer ")) {
    const token = header.slice("Bearer ".length).trim();
    return authService.verifyToken(token).sub;
  }
  if (req.body && req.body.userId !== undefined) {
    return Number(req.body.userId);
  }
  return null;
}

router.get("/me", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = Number(req.authUser?.sub);
    const bookings = await db.orm.Booking
      .where({ userId })
      .all();
    return res.status(200).json(bookings);
  } catch (err) {
    return sendServiceError(res, err, "Failed to fetch user bookings");
  }
});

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
    const userId = resolveRequestUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const booking = await bookingService.bookTickets({
      userId,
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
    const userId = resolveRequestUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const cancelled = await bookingService.cancelBooking(bookingId, userId);
    return res.status(200).json(cancelled);
  } catch (err) {
    return sendServiceError(res, err, "Failed to cancel booking");
  }
});

export default router;
