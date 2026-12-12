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
  private async ensureUniqueEventCode(eventCode: string, excludeEventId?: number) {
    const existing = await db.orm.Event
      .where({ eventCode })
      .first();

    if (existing && existing.id !== excludeEventId) {
      throw new Error("Event code already exists");
    }
  }

  async createEvent(input: CreateEventInput) {
    await this.ensureUniqueEventCode(input.eventCode);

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
      await this.ensureUniqueEventCode(input.eventCode, id);
    }

    return db.orm.Event
      .where({ id })
      .update(input);
  }
}
