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
  seatsAvailable: number;
}

export type UpdateEventPayload = Partial<CreateEventPayload>;

export interface BookingItem {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  status: string;
}

export interface AuthUser {
  id: number;
  email: string;
  name: string | null;
  role: string;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

function authHeaders(token?: string | null): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function parseJson<T>(res: Response, fallbackError: string): Promise<T> {
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error ?? fallbackError);
  }
  return data as T;
}

export function registerUser(payload: {
  email: string;
  name: string;
  password: string;
  role?: "USER" | "ADMIN";
}): Promise<AuthUser> {
  return fetch(`${API_BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).then((res) => parseJson<AuthUser>(res, "Failed to register"));
}

export function loginUser(payload: {
  email: string;
  password: string;
}): Promise<LoginResponse> {
  return fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).then((res) => parseJson<LoginResponse>(res, "Failed to log in"));
}

export function fetchEvents(): Promise<EventItem[]> {
  return fetch(`${API_BASE}/api/events`).then((res) =>
    parseJson<EventItem[]>(res, "Failed to load events")
  );
}

export function createEvent(payload: CreateEventPayload, token?: string | null): Promise<EventItem> {
  return fetch(`${API_BASE}/api/events`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  }).then((res) => parseJson<EventItem>(res, "Failed to create event"));
}

export function updateEventById(
  eventId: number,
  payload: UpdateEventPayload,
  token?: string | null
): Promise<EventItem> {
  return fetch(`${API_BASE}/api/events/${eventId}`, {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  }).then((res) => parseJson<EventItem>(res, "Failed to update event"));
}

export function addEventSeats(
  eventId: number,
  seats: number,
  token?: string | null
): Promise<EventItem> {
  return fetch(`${API_BASE}/api/events/${eventId}/add-seats`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({ seats }),
  }).then((res) => parseJson<EventItem>(res, "Failed to add seats"));
}

export function deleteEventById(eventId: number, token?: string | null): Promise<void> {
  return fetch(`${API_BASE}/api/events/${eventId}`, {
    method: "DELETE",
    headers: authHeaders(token),
  }).then((res) => parseJson<void>(res, "Failed to delete event"));
}

export function fetchUserBookings(userId: number, token?: string | null): Promise<BookingItem[]> {
  const url = token
    ? `${API_BASE}/api/bookings/me`
    : `${API_BASE}/api/bookings?userId=${userId}`;
  const init: RequestInit | undefined = token
    ? { headers: { Authorization: `Bearer ${token}` } }
    : undefined;
  return fetch(url, init).then((res) =>
    parseJson<BookingItem[]>(res, "Failed to load bookings")
  );
}

export function createBooking(
  payload: {
    userId: number;
    eventId: number;
    tickets: number;
  },
  token?: string | null
): Promise<BookingItem> {
  const endpoint = token
    ? `${API_BASE}/api/events/${payload.eventId}/book`
    : `${API_BASE}/api/bookings`;
  const body = token
    ? JSON.stringify({ tickets: payload.tickets })
    : JSON.stringify(payload);

  return fetch(endpoint, {
    method: "POST",
    headers: authHeaders(token),
    body,
  }).then((res) => parseJson<BookingItem>(res, "Failed to book tickets"));
}

export function cancelBooking(
  bookingId: number,
  userId: number,
  token?: string | null
): Promise<BookingItem> {
  return fetch(`${API_BASE}/api/bookings/${bookingId}/cancel`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({ userId }),
  }).then((res) => parseJson<BookingItem>(res, "Failed to cancel booking"));
}
