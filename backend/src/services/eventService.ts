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

export interface EventSearchCriteria {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  from?: Date;
  to?: Date;
}

export class EventService {
  private async ensureUniqueEventCode(eventCode: string, excludeEventId?: number) {
    const existing = await db.orm.Event
      .where({ eventCode })
      .first();

    if (existing && existing.id !== excludeEventId) {
      throw new Error("Event code already exists");
    }
  }

  private validateEventFields(input: Partial<CreateEventInput>, requireAll: boolean) {
    const stringFields: Array<[keyof CreateEventInput, string]> = [
      ["eventCode", "Event code"],
      ["name", "Event name"],
      ["venue", "Venue"],
      ["category", "Category"],
    ];

    for (const [key, label] of stringFields) {
      const value = input[key];
      if (requireAll || value !== undefined) {
        if (typeof value !== "string" || value.trim().length === 0) {
          throw new Error(`${label} is required`);
        }
      }
    }

    if (requireAll || input.startsAt !== undefined) {
      if (!(input.startsAt instanceof Date) || Number.isNaN(input.startsAt.getTime())) {
        throw new Error("Valid event start date and time is required");
      }
    }

    if (requireAll || input.ticketPrice !== undefined) {
      if (typeof input.ticketPrice !== "number" || !Number.isFinite(input.ticketPrice) || input.ticketPrice < 0) {
        throw new Error("Ticket price must be a non-negative number");
      }
    }

    if (requireAll || input.seatsAvailable !== undefined) {
      if (!Number.isInteger(input.seatsAvailable) || (input.seatsAvailable ?? -1) < 0) {
        throw new Error("Seats available must be a non-negative whole number");
      }
    }
  }

  async listUpcomingEvents() {
    const all = await db.orm.Event.all();
    const now = Date.now();
    return all.filter((ev) => new Date(ev.startsAt as unknown as string).getTime() > now);
  }

  async createEvent(input: CreateEventInput) {
    this.validateEventFields(input, true);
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
    const existing = await db.orm.Event
      .where({ id })
      .first();

    if (!existing) {
      throw new Error("Event not found");
    }

    this.validateEventFields(input, false);

    if (input.eventCode !== undefined) {
      await this.ensureUniqueEventCode(input.eventCode, id);
    }

    const updated = await db.orm.Event
      .where({ id })
      .update(input);

    const refreshed = await db.orm.Event
      .where({ id })
      .first();

    return refreshed ?? updated;
  }

  async addSeats(eventId: number, seats: number) {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new Error("Seats to add must be a whole number of at least 1");
    }

    const existing = await db.orm.Event
      .where({ id: eventId })
      .first();

    if (!existing) {
      throw new Error("Event not found");
    }

    await db.orm.Event
      .where({ id: eventId })
      .update({
        seatsAvailable: Number(existing.seatsAvailable) + seats,
      });

    const refreshed = await db.orm.Event
      .where({ id: eventId })
      .first();

    return refreshed;
  }

  async deleteEvent(id: number) {
    const existing = await db.orm.Event
      .where({ id })
      .first();

    if (!existing) {
      throw new Error("Event not found");
    }

    await db.orm.Event
      .where({ id })
      .delete();
  }

  async searchEvents(criteria: EventSearchCriteria) {
    const all = await db.orm.Event.all();
    const q = criteria.q?.trim().toLowerCase();
    const name = criteria.name?.trim().toLowerCase();
    const venue = criteria.venue?.trim().toLowerCase();
    const category = criteria.category?.trim().toLowerCase();

    return all.filter((ev) => {
      const evName = String(ev.name ?? "").toLowerCase();
      const evVenue = String(ev.venue ?? "").toLowerCase();
      const evCategory = String(ev.category ?? "").toLowerCase();
      const evCode = String(ev.eventCode ?? "").toLowerCase();
      const price = Number(ev.ticketPrice);
      const startsAtMs = new Date(ev.startsAt as unknown as string).getTime();

      if (q) {
        const hay = `${evName} ${evVenue} ${evCategory} ${evCode}`;
        if (!hay.includes(q)) return false;
      }
      if (name && !evName.includes(name)) return false;
      if (venue && !evVenue.includes(venue)) return false;
      if (category && evCategory !== category) return false;
      if (criteria.minPrice !== undefined && !Number.isNaN(criteria.minPrice) && price < criteria.minPrice) {
        return false;
      }
      if (criteria.maxPrice !== undefined && !Number.isNaN(criteria.maxPrice) && price > criteria.maxPrice) {
        return false;
      }
      if (criteria.from && !Number.isNaN(criteria.from.getTime()) && startsAtMs < criteria.from.getTime()) {
        return false;
      }
      if (criteria.to && !Number.isNaN(criteria.to.getTime()) && startsAtMs > criteria.to.getTime()) {
        return false;
      }
      return true;
    });
  }
}
