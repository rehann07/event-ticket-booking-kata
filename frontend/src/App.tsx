import { useEffect, useState } from "react";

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

export interface BookingItem {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  status: string;
}

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export default function App() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookingMessage, setBookingMessage] = useState<string | null>(null);
  const [ticketCounts, setTicketCounts] = useState<Record<number, number>>({});
  const [userId, setUserId] = useState<number>(1);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const [eventsRes, bookingsRes] = await Promise.all([
          fetch(`${API_BASE}/api/events`),
          fetch(`${API_BASE}/api/bookings?userId=${userId}`),
        ]);

        if (!eventsRes.ok) {
          throw new Error("Failed to load events");
        }
        if (!bookingsRes.ok) {
          throw new Error("Failed to load bookings");
        }

        const [eventsData, bookingsData]: [EventItem[], BookingItem[]] = await Promise.all([
          eventsRes.json(),
          bookingsRes.json(),
        ]);

        if (active) {
          setEvents(eventsData);
          setBookings(bookingsData);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load data");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [userId]);

  function getTicketCount(eventId: number) {
    return ticketCounts[eventId] ?? 1;
  }

  function handleTicketChange(eventId: number, value: string) {
    const parsed = Number(value);
    setTicketCounts((prev) => ({
      ...prev,
      [eventId]: Number.isNaN(parsed) ? 0 : parsed,
    }));
  }

  async function handleBookTickets(event: EventItem) {
    const tickets = getTicketCount(event.id);
    setBookingMessage(null);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/api/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          eventId: event.id,
          tickets,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to book tickets");
      }

      const booking: BookingItem = data;
      setEvents((prev) =>
        prev.map((item) =>
          item.id === event.id
            ? { ...item, seatsAvailable: Math.max(0, item.seatsAvailable - booking.tickets) }
            : item
        )
      );
      setBookings((prev) => [...prev, booking]);
      setBookingMessage(`Booking #${booking.id} confirmed for ${event.name} (₹${booking.totalPrice}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to book tickets");
    }
  }

  async function handleCancelBooking(booking: BookingItem) {
    setBookingMessage(null);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/api/bookings/${booking.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to cancel booking");
      }

      const updated: BookingItem = data;
      setBookings((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setEvents((prev) =>
        prev.map((item) =>
          item.id === updated.eventId
            ? { ...item, seatsAvailable: item.seatsAvailable + updated.tickets }
            : item
        )
      );
      setBookingMessage(`Booking #${updated.id} cancelled.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to cancel booking");
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight">Event Ticket Booking</h1>
          <label className="text-sm text-slate-300 flex items-center gap-2">
            <span>User ID</span>
            <input
              type="number"
              min={1}
              value={userId}
              onChange={(e) => setUserId(Number(e.target.value) || 1)}
              className="w-20 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-100"
            />
          </label>
        </div>

        {loading && <p className="text-slate-400">Loading events...</p>}
        {error && <p className="text-rose-400">{error}</p>}
        {bookingMessage && <p className="text-emerald-400">{bookingMessage}</p>}

        {!loading && !error && (
          <section aria-label="Events" className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {events.map((event) => {
              const inputId = `tickets-${event.id}`;
              return (
                <article
                  key={event.id}
                  className="rounded-xl border border-slate-800 bg-slate-900 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{event.eventCode}</span>
                    <span className="uppercase">{event.category}</span>
                  </div>
                  <h2 className="text-lg font-semibold">{event.name}</h2>
                  <p className="text-sm text-slate-300">{event.venue}</p>
                  <div className="flex items-center justify-between pt-2 text-sm">
                    <span>₹{event.ticketPrice}</span>
                    <span>{event.seatsAvailable} seats left</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800">
                    <label htmlFor={inputId} className="text-xs text-slate-300 flex items-center gap-2">
                      <span>Tickets</span>
                      <input
                        id={inputId}
                        type="number"
                        min={1}
                        value={getTicketCount(event.id)}
                        onChange={(e) => handleTicketChange(event.id, e.target.value)}
                        className="w-20 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-sm text-slate-100"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => handleBookTickets(event)}
                      className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-sm font-medium text-white cursor-pointer"
                    >
                      Book Tickets
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        <section aria-label="My Bookings" className="space-y-3">
          <h2 className="text-xl font-semibold">My Bookings</h2>
          {bookings.length === 0 ? (
            <p className="text-sm text-slate-400">No bookings yet.</p>
          ) : (
            <div className="space-y-2">
              {bookings.map((booking) => (
                <div
                  key={booking.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-900 px-4 py-3 text-sm"
                >
                  <div>
                    <span className="font-medium">Booking #{booking.id}</span>{" "}
                    <span className="text-slate-400">
                      ({booking.tickets} tickets · ₹{booking.totalPrice})
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="capitalize">{booking.status}</span>
                    {booking.status === "confirmed" && (
                      <button
                        type="button"
                        onClick={() => handleCancelBooking(booking)}
                        className="rounded-lg border border-rose-500/50 bg-rose-950/40 hover:bg-rose-900/50 px-3 py-1 text-xs font-medium text-rose-200 cursor-pointer"
                      >
                        Cancel Booking
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
