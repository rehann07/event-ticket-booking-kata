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

/** Returns true when a booking is confirmed and its event has not started yet. */
export function isBookingCancellable(booking: BookingItem, events: EventItem[]): boolean {
  if (booking.status !== "confirmed") {
    return false;
  }
  const event = events.find((item) => item.id === booking.eventId);
  return !event || isEventUpcoming(event.startsAt);
}
