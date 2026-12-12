import { db } from "../prisma/db.js";

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAt: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export class EventService {
  async createEvent(input: CreateEventInput) {
    const existing = await db.event
      .findUnique({ where: { eventCode: input.eventCode } })
      .execute();

    if (existing) {
      throw new Error("Event code already exists");
    }

    return db.event
      .create({
        data: {
          eventCode: input.eventCode,
          name: input.name,
          venue: input.venue,
          category: input.category,
          startsAt: input.startsAt,
          ticketPrice: input.ticketPrice,
          seatsAvailable: input.seatsAvailable,
        },
      })
      .execute();
  }
}
