import type { EventItem } from "../api/bookingApi";

export interface EventFilterOptions {
  query?: string;
  category?: string;
  maxPrice?: number | null;
  fromDate?: string;
  toDate?: string;
}

/** Filters events by text query, category, max price, and start date range. */
export function filterEvents(
  events: EventItem[],
  criteria: string | EventFilterOptions
): EventItem[] {
  const options: EventFilterOptions =
    typeof criteria === "string" ? { query: criteria } : criteria;

  const normalizedQuery = options.query?.trim().toLowerCase() ?? "";
  const normalizedCategory = options.category?.trim().toLowerCase() ?? "";
  const maxPrice =
    options.maxPrice !== undefined && options.maxPrice !== null && !Number.isNaN(options.maxPrice)
      ? options.maxPrice
      : null;
  const fromMs = options.fromDate ? new Date(options.fromDate).getTime() : NaN;
  const toIso =
    options.toDate && !options.toDate.includes("T")
      ? `${options.toDate}T23:59:59.999Z`
      : options.toDate;
  const toMs = toIso ? new Date(toIso).getTime() : NaN;

  return events.filter((event) => {
    if (normalizedQuery) {
      const matchesQuery = [event.name, event.venue, event.category, event.eventCode].some(
        (field) => field.toLowerCase().includes(normalizedQuery)
      );
      if (!matchesQuery) {
        return false;
      }
    }

    if (normalizedCategory && event.category.toLowerCase() !== normalizedCategory) {
      return false;
    }

    if (maxPrice !== null && event.ticketPrice > maxPrice) {
      return false;
    }

    const startsAtMs = new Date(event.startsAt).getTime();
    if (!Number.isNaN(fromMs) && (Number.isNaN(startsAtMs) || startsAtMs < fromMs)) {
      return false;
    }
    if (!Number.isNaN(toMs) && (Number.isNaN(startsAtMs) || startsAtMs > toMs)) {
      return false;
    }

    return true;
  });
}
