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

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export default function App() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold tracking-tight mb-6">Event Ticket Booking</h1>

        {loading && <p className="text-slate-400">Loading events...</p>}
        {error && <p className="text-rose-400">{error}</p>}

        {!loading && !error && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {events.map((event) => (
              <article
                key={event.id}
                className="rounded-xl border border-slate-800 bg-slate-900 p-4 space-y-2"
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
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
