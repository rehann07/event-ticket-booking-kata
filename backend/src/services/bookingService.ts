import { db } from "../prisma/db.js";

export interface BookTicketsInput {
  userId: number;
  eventId: number;
  tickets: number;
}

export class BookingService {
  private async findEventOrThrow(eventId: number) {
    const event = await db.orm.Event
      .where({ id: eventId })
      .first();

    if (!event) {
      throw new Error("Event not found");
    }

    return event;
  }

  private assertEventNotStarted(
    startsAt: Date | string,
    message = "Cannot book tickets for a past event or an event that has already started"
  ) {
    if (new Date(startsAt).getTime() <= Date.now()) {
      throw new Error(message);
    }
  }

  private async adjustAvailableSeats(eventId: number, currentSeats: number, delta: number) {
    await db.orm.Event
      .where({ id: eventId })
      .update({
        seatsAvailable: currentSeats + delta,
      });
  }

  async bookTickets(input: BookTicketsInput) {
    if (!Number.isInteger(input.tickets) || input.tickets < 1) {
      throw new Error("Ticket count must be a whole number of at least 1");
    }

    const event = await this.findEventOrThrow(input.eventId);
    this.assertEventNotStarted(event.startsAt);

    if (input.tickets > event.seatsAvailable) {
      throw new Error("Requested tickets exceed seats available");
    }

    const booking = await db.orm.Booking.create({
      userId: input.userId,
      eventId: input.eventId,
      tickets: input.tickets,
      totalPrice: event.ticketPrice * input.tickets,
      status: "confirmed",
    });

    await this.adjustAvailableSeats(event.id, event.seatsAvailable, -input.tickets);
    return booking;
  }

  async cancelBooking(bookingId: number, userId: number) {
    const booking = await db.orm.Booking
      .where({ id: bookingId })
      .first();

    if (!booking) {
      throw new Error("Booking not found");
    }

    if (booking.userId !== userId) {
      throw new Error("Only the user who made the booking can cancel it");
    }

    if (booking.status === "cancelled") {
      throw new Error("Booking is already cancelled and cannot be cancelled twice");
    }

    const event = await this.findEventOrThrow(booking.eventId);
    this.assertEventNotStarted(
      event.startsAt,
      "Bookings can only be cancelled before the event starts"
    );

    const updatedBooking = await db.orm.Booking
      .where({ id: booking.id })
      .update({ status: "cancelled" });

    await this.adjustAvailableSeats(event.id, event.seatsAvailable, booking.tickets);
    return updatedBooking;
  }
}
