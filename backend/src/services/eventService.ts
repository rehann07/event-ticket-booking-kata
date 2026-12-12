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

export type UpdateEventInput = Partial<CreateEventInput>;

export class EventService {
  async createEvent(input: CreateEventInput) {
    const existing = await db.orm.Event
      .where({ eventCode: input.eventCode })
      .first();

    if (existing) {
      throw new Error("Event code already exists");
    }

    return db.orm.Event.create({
      eventCode: input.eventCode,
      name: input.name,
      venue: input.venue,
      category: input.category,
      startsAt: input.startsAt,
      ticketPrice: input.ticketPrice,
      seatsAvailable: input.seatsAvailable,
    });
  }

  async updateEvent(id: number, input: UpdateEventInput) {
    if (input.eventCode !== undefined) {
      const existing = await db.orm.Event
        .where({ eventCode: input.eventCode })
        .first();

      if (existing && existing.id !== id) {
        throw new Error("Event code already exists");
      }
    }

    return db.orm.Event
      .where({ id })
      .update(input);
  }
}
