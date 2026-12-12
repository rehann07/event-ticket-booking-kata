import type { BookingItem, EventItem } from "../api/bookingApi";

/** Returns true if an event start timestamp is valid and still in the future. */
export function isEventUpcoming(startsAt: string): boolean {
  const startsMs = new Date(startsAt).getTime();
  return Number.isNaN(startsMs) || startsMs > Date.now();
}

/** Returns true when an event has available seats and has not started yet. */
export function isEventBookable(event: EventItem): boolean {
  return event.seatsAvailable > 0 && isEventUpcoming(event.startsAt);
}

/** Returns a status badge label when an event cannot be booked. */
export function getEventStatusBadge(event: EventItem): "Sold Out" | "Event Started" | null {
  if (event.seatsAvailable <= 0) {
    return "Sold Out";
  }
  if (!isEventUpcoming(event.startsAt)) {
    return "Event Started";
  }
  return null;
}

/** Formats an ISO timestamp into a readable date/time string. */
export function formatEventDate(startsAt: string): string {
  const parsed = new Date(startsAt);
  if (Number.isNaN(parsed.getTime())) {
    return startsAt;
  }
  return parsed.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Returns true when a booking is confirmed and its event has not started yet. */
export function isBookingCancellable(booking: BookingItem, events: EventItem[]): boolean {
  if (booking.status !== "confirmed") {
    return false;
  }
  const event = events.find((item) => item.id === booking.eventId);
  return !event || isEventUpcoming(event.startsAt);
}
