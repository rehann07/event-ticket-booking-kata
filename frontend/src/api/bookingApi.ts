export interface EventItem {
  id: number;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface CreateEventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: number;
  totalSeats: number;
}

export interface BookingItem {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  status: string;
}

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

async function parseJson<T>(res: Response, fallbackError: string): Promise<T> {
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error ?? fallbackError);
  }
  return data as T;
}

export function fetchEvents(): Promise<EventItem[]> {
  return fetch(`${API_BASE}/api/events`).then((res) =>
    parseJson<EventItem[]>(res, "Failed to load events")
  );
}

export function createEvent(payload: CreateEventPayload): Promise<EventItem> {
  return fetch(`${API_BASE}/api/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).then((res) => parseJson<EventItem>(res, "Failed to create event"));
}

export function fetchUserBookings(userId: number): Promise<BookingItem[]> {
  return fetch(`${API_BASE}/api/bookings?userId=${userId}`).then((res) =>
    parseJson<BookingItem[]>(res, "Failed to load bookings")
  );
}

export function createBooking(payload: {
  userId: number;
  eventId: number;
  tickets: number;
}): Promise<BookingItem> {
  return fetch(`${API_BASE}/api/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).then((res) => parseJson<BookingItem>(res, "Failed to book tickets"));
}

export function cancelBooking(bookingId: number, userId: number): Promise<BookingItem> {
  return fetch(`${API_BASE}/api/bookings/${bookingId}/cancel`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId }),
  }).then((res) => parseJson<BookingItem>(res, "Failed to cancel booking"));
}
