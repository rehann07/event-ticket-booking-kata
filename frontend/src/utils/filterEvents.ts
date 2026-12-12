import type { EventItem } from "../api/bookingApi";

/** Filters events case-insensitively by name, category, or eventCode. */
export function filterEvents(events: EventItem[], query: string): EventItem[] {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) {
    return events;
  }

  return events.filter((event) =>
    [event.name, event.category, event.eventCode].some((field) =>
      field.toLowerCase().includes(normalizedQuery)
    )
  );
}
