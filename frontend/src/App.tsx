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

interface BookingResponse {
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookingMessage, setBookingMessage] = useState<string | null>(null);
  const [ticketCounts, setTicketCounts] = useState<Record<number, number>>({});
  const [userId, setUserId] = useState<number>(1);

  useEffect(() => {
    let active = true;

    async function loadEvents() {
      try {
        const res = await fetch(`${API_BASE}/api/events`);
        if (!res.ok) {
          throw new Error("Failed to load events");
        }
        const data: EventItem[] = await res.json();
        if (active) {
          setEvents(data);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load events");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadEvents();

    return () => {
      active = false;
    };
  }, []);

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

      const booking: BookingResponse = data;
      setEvents((prev) =>
        prev.map((item) =>
          item.id === event.id
            ? { ...item, seatsAvailable: Math.max(0, item.seatsAvailable - booking.tickets) }
            : item
        )
      );
      setBookingMessage(`Booking #${booking.id} confirmed for ${event.name} (₹${booking.totalPrice}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to book tickets");
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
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
        {error && <p className="text-rose-400 mb-4">{error}</p>}
        {bookingMessage && <p className="text-emerald-400 mb-4">{bookingMessage}</p>}

        {!loading && !error && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
          </div>
        )}
      </div>
    </main>
  );
}
