import { db } from "../prisma/db.js";

export interface BookTicketsInput {
  userId: number;
  eventId: number;
  tickets: number;
}

export class BookingService {
  async bookTickets(input: BookTicketsInput) {
    const event = await db.orm.Event
      .where({ id: input.eventId })
      .first();

    if (!event) {
      throw new Error("Event not found");
    }

    if (new Date(event.startsAt).getTime() <= Date.now()) {
      throw new Error("Cannot book tickets for a past event or an event that has already started");
    }

    return db.orm.Booking.create({
      userId: input.userId,
      eventId: input.eventId,
      tickets: input.tickets,
      totalPrice: event.ticketPrice * input.tickets,
      status: "confirmed",
    });
  }
}
