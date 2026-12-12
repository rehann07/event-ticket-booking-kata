import { useEffect, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import {
  addEventSeats,
  cancelBooking,
  createBooking,
  createEvent,
  deleteEventById,
  fetchEvents,
  fetchUserBookings,
  loginUser,
  registerUser,
  updateEventById,
  type AuthUser,
  type BookingItem,
  type EventItem,
} from "./api/bookingApi";
import {
  formatEventDate,
  getEventStatusBadge,
  isBookingCancellable,
  isEventBookable,
} from "./utils/eventStatus";
import { clearStoredAuth, loadStoredAuth, saveStoredAuth } from "./utils/authStorage";
import { filterEvents } from "./utils/filterEvents";
import EventFiltersBar from "./components/EventFiltersBar";

export type { BookingItem, EventItem };

const DEFAULT_STARTS_AT = "2027-03-10T18:00:00.000Z";

export default function App() {
  const initialAuth = loadStoredAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookingMessage, setBookingMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"all" | "events" | "bookings">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [maxPriceFilter, setMaxPriceFilter] = useState("");
  const [fromDateFilter, setFromDateFilter] = useState("");
  const [toDateFilter, setToDateFilter] = useState("");
  const [ticketCounts, setTicketCounts] = useState<Record<number, number>>({});
  const [seatAdditions, setSeatAdditions] = useState<Record<number, number>>({});
  const [editingEventId, setEditingEventId] = useState<number | null>(null);
  const [editEventCode, setEditEventCode] = useState("");
  const [editName, setEditName] = useState("");
  const [editVenue, setEditVenue] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editStartsAt, setEditStartsAt] = useState("");
  const [editTicketPrice, setEditTicketPrice] = useState("");
  const [editSeatsAvailable, setEditSeatsAvailable] = useState("");
  const [userId, setUserId] = useState<number>(initialAuth.user?.id ?? 1);
  const [token, setToken] = useState<string | null>(initialAuth.token);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(initialAuth.user);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [registerName, setRegisterName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");

  const [eventCode, setEventCode] = useState("");
  const [eventName, setEventName] = useState("");
  const [venue, setVenue] = useState("");
  const [category, setCategory] = useState("");
  const [startsAt, setStartsAt] = useState(DEFAULT_STARTS_AT);
  const [ticketPrice, setTicketPrice] = useState("100");
  const [totalSeats, setTotalSeats] = useState("50");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const [eventsData, bookingsData] = await Promise.all([
          fetchEvents(),
          fetchUserBookings(userId, token),
        ]);

        if (active) {
          setEvents(eventsData);
          setBookings(Array.isArray(bookingsData) ? bookingsData : []);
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
  }, [userId, token]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBookingMessage(null);
    try {
      const res = await loginUser({ email: loginEmail, password: loginPassword });
      saveStoredAuth(res.token, res.user);
      setToken(res.token);
      setCurrentUser(res.user);
      setUserId(res.user.id);
      setLoginPassword("");
      setBookingMessage(`Logged in as ${res.user.email} (${res.user.role}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to log in");
    }
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBookingMessage(null);
    try {
      const created = await registerUser({
        name: registerName,
        email: registerEmail,
        password: registerPassword,
      });
      setRegisterName("");
      setRegisterEmail("");
      setRegisterPassword("");
      setBookingMessage(`Registered account for ${created.email}. Please log in.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to register");
    }
  }

  function handleLogout() {
    clearStoredAuth();
    setToken(null);
    setCurrentUser(null);
    setEditingEventId(null);
    setUserId(1);
    setBookingMessage("Logged out.");
  }

  function updateNumericMap(
    setter: Dispatch<SetStateAction<Record<number, number>>>,
    eventId: number,
    value: string
  ) {
    const parsed = Number(value);
    setter((prev) => ({
      ...prev,
      [eventId]: Number.isNaN(parsed) ? 0 : parsed,
    }));
  }

  function getTicketCount(eventId: number) {
    return ticketCounts[eventId] ?? 1;
  }

  function handleTicketChange(eventId: number, value: string) {
    updateNumericMap(setTicketCounts, eventId, value);
  }

  function getSeatAddition(eventId: number) {
    return seatAdditions[eventId] ?? 10;
  }

  function handleSeatAdditionChange(eventId: number, value: string) {
    updateNumericMap(setSeatAdditions, eventId, value);
  }

  function startEditingEvent(event: EventItem) {
    setEditingEventId(event.id);
    setEditEventCode(event.eventCode);
    setEditName(event.name);
    setEditVenue(event.venue);
    setEditCategory(event.category);
    setEditStartsAt(event.startsAt);
    setEditTicketPrice(String(event.ticketPrice));
    setEditSeatsAvailable(String(event.seatsAvailable));
  }

  async function handleSaveEventEdit(e: FormEvent, eventId: number) {
    e.preventDefault();
    setBookingMessage(null);
    setError(null);
    try {
      const updated = await updateEventById(
        eventId,
        {
          eventCode: editEventCode.trim(),
          name: editName.trim(),
          venue: editVenue.trim(),
          category: editCategory.trim(),
          startsAt: editStartsAt.trim(),
          ticketPrice: Number(editTicketPrice),
          seatsAvailable: Number(editSeatsAvailable),
        },
        token
      );
      setEvents((prev) => prev.map((item) => (item.id === eventId ? updated : item)));
      setEditingEventId(null);
      setBookingMessage(`Updated event ${updated.name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update event");
    }
  }

  async function handleAddSeats(eventId: number) {
    setBookingMessage(null);
    setError(null);
    try {
      const updated = await addEventSeats(eventId, getSeatAddition(eventId), token);
      setEvents((prev) => prev.map((item) => (item.id === eventId ? updated : item)));
      setBookingMessage(`Added seats to ${updated.name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add seats");
    }
  }

  async function handleDeleteEvent(eventId: number) {
    setBookingMessage(null);
    setError(null);
    try {
      await deleteEventById(eventId, token);
      setEvents((prev) => prev.filter((item) => item.id !== eventId));
      setBookingMessage(`Event #${eventId} deleted.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete event");
    }
  }

  async function handleCreateEvent(e: FormEvent) {
    e.preventDefault();
    setBookingMessage(null);
    setError(null);

    try {
      const created = await createEvent(
        {
          eventCode: eventCode.trim(),
          name: eventName.trim(),
          venue: venue.trim(),
          category: category.trim(),
          startsAt,
          ticketPrice: Number(ticketPrice),
          seatsAvailable: Number(totalSeats),
        },
        token
      );

      setEvents((prev) => [...prev, created]);
      setEventCode("");
      setEventName("");
      setVenue("");
      setCategory("");
      setBookingMessage(`Created event ${created.name} (${created.eventCode}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create event");
    }
  }

  async function handleBookTickets(event: EventItem) {
    const tickets = getTicketCount(event.id);
    setBookingMessage(null);
    setError(null);

    try {
      const booking = await createBooking(
        {
          userId,
          eventId: event.id,
          tickets,
        },
        token
      );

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
      const updated = await cancelBooking(booking.id, userId, token);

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

  const parsedMaxPrice = maxPriceFilter.trim() !== "" ? Number(maxPriceFilter) : null;
  const availableCategories = Array.from(new Set(events.map((ev) => ev.category))).sort();
  const filteredEvents = filterEvents(events, {
    query: searchQuery,
    category: categoryFilter,
    maxPrice: parsedMaxPrice,
    fromDate: fromDateFilter,
    toDate: toDateFilter,
  });
  const hasActiveFilters = Boolean(
    searchQuery || categoryFilter || maxPriceFilter || fromDateFilter || toDateFilter
  );

  function clearFilters() {
    setSearchQuery("");
    setCategoryFilter("");
    setMaxPriceFilter("");
    setFromDateFilter("");
    setToDateFilter("");
  }

  const inputClass =
    "w-full rounded-lg border border-slate-700/80 bg-slate-950/90 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none transition";

  return (
    <main className="min-h-screen bg-slate-950 bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.16),_transparent_55%)] text-slate-100 pb-16">
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-950/60"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V9Z" />
                  <path d="M13 7v10" strokeDasharray="2 2" />
                </svg>
              </span>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Event Ticket Booking
              </h1>
            </div>

            <div
              role="tablist"
              aria-label="Navigation"
              className="inline-flex items-center rounded-xl border border-slate-800 bg-slate-900/90 p-1 gap-1"
            >
              {(
                [
                  ["all", "All"],
                  ["events", "Events"],
                  ["bookings", "My Bookings"],
                ] as const
              ).map(([tabKey, label]) => (
                <button
                  key={tabKey}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tabKey}
                  onClick={() => setActiveTab(tabKey)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition ${
                    activeTab === tabKey
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-slate-300 hover:text-white hover:bg-slate-800/80"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {currentUser ? (
              <>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
                  {currentUser.email} ({currentUser.role})
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 cursor-pointer transition"
                >
                  Log out
                </button>
              </>
            ) : (
              <label className="text-xs font-medium text-slate-300 flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-1.5">
                <span>User ID</span>
                <input
                  type="number"
                  min={1}
                  value={userId}
                  onChange={(e) => setUserId(Number(e.target.value) || 1)}
                  className="w-16 rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
                />
              </label>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/80 bg-slate-900/60 px-5 py-4 shadow-lg shadow-black/20">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              Live Box Office
            </p>
            <p className="text-sm text-slate-300 mt-0.5">
              Browse upcoming concerts, conferences, sports, and theatre events — reserve seats in seconds.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-1.5 text-slate-300">
              <strong className="text-white">{events.length}</strong> events
            </span>
            <span className="rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-1.5 text-slate-300">
              <strong className="text-white">{bookings.length}</strong> bookings
            </span>
          </div>
        </div>

        {!currentUser && (
          <section
            aria-label="Authentication"
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            <form
              onSubmit={handleLogin}
              className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-6 shadow-xl shadow-black/30 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">Login</h2>
                <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-medium text-indigo-300">
                  Existing User
                </span>
              </div>
              <label className="text-xs font-medium text-slate-300 block space-y-1.5">
                <span>Login Email</span>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </label>
              <label className="text-xs font-medium text-slate-300 block space-y-1.5">
                <span>Login Password</span>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className={inputClass}
                />
              </label>
              <button
                type="submit"
                className="w-full rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-950/50 cursor-pointer transition"
              >
                Log in
              </button>
            </form>

            <form
              onSubmit={handleRegister}
              className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-6 shadow-xl shadow-black/30 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">Register</h2>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                  New Account
                </span>
              </div>
              <label className="text-xs font-medium text-slate-300 block space-y-1.5">
                <span>Register Name</span>
                <input
                  type="text"
                  value={registerName}
                  onChange={(e) => setRegisterName(e.target.value)}
                  placeholder="Full name"
                  className={inputClass}
                />
              </label>
              <label className="text-xs font-medium text-slate-300 block space-y-1.5">
                <span>Register Email</span>
                <input
                  type="email"
                  value={registerEmail}
                  onChange={(e) => setRegisterEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </label>
              <label className="text-xs font-medium text-slate-300 block space-y-1.5">
                <span>Register Password</span>
                <input
                  type="password"
                  value={registerPassword}
                  onChange={(e) => setRegisterPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className={inputClass}
                />
              </label>
              <button
                type="submit"
                className="w-full rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 px-4 py-2 text-sm font-semibold text-white cursor-pointer transition"
              >
                Register
              </button>
            </form>
          </section>
        )}

        {loading && (
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-6 text-center text-sm text-slate-400">
            Loading events...
          </div>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-4 py-3 text-sm font-medium text-rose-200"
          >
            {error}
          </p>
        )}
        {bookingMessage && (
          <p className="rounded-xl border border-emerald-500/40 bg-emerald-950/50 px-4 py-3 text-sm font-medium text-emerald-200">
            {bookingMessage}
          </p>
        )}

        {currentUser?.role === "ADMIN" && (
          <section
            aria-label="Create Event"
            className="rounded-2xl border border-emerald-500/30 bg-slate-900/80 p-6 shadow-xl shadow-black/30 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Create Event</h2>
              <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-300">
                Admin Panel
              </span>
            </div>
            <form onSubmit={handleCreateEvent} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
              <label className="text-xs font-medium text-slate-300 space-y-1.5">
                <span>Event Code</span>
                <input
                  type="text"
                  value={eventCode}
                  onChange={(e) => setEventCode(e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="text-xs font-medium text-slate-300 space-y-1.5">
                <span>Event Name</span>
                <input
                  type="text"
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="text-xs font-medium text-slate-300 space-y-1.5">
                <span>Venue</span>
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="text-xs font-medium text-slate-300 space-y-1.5">
                <span>Category</span>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="text-xs font-medium text-slate-300 space-y-1.5">
                <span>Ticket Price</span>
                <input
                  type="number"
                  min={0}
                  value={ticketPrice}
                  onChange={(e) => setTicketPrice(e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="text-xs font-medium text-slate-300 space-y-1.5">
                <span>Total Seats</span>
                <input
                  type="number"
                  min={1}
                  value={totalSeats}
                  onChange={(e) => setTotalSeats(e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="text-xs font-medium text-slate-300 space-y-1.5 sm:col-span-2">
                <span>Starts At</span>
                <input
                  type="text"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                  className={inputClass}
                />
              </label>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-emerald-950/50 cursor-pointer transition"
                >
                  Create Event
                </button>
              </div>
            </form>
          </section>
        )}

        {!loading && !error && (activeTab === "all" || activeTab === "events") && (
          <div className="space-y-5">
            <EventFiltersBar
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              categoryFilter={categoryFilter}
              onCategoryFilterChange={setCategoryFilter}
              availableCategories={availableCategories}
              maxPriceFilter={maxPriceFilter}
              onMaxPriceFilterChange={setMaxPriceFilter}
              fromDateFilter={fromDateFilter}
              onFromDateFilterChange={setFromDateFilter}
              toDateFilter={toDateFilter}
              onToDateFilterChange={setToDateFilter}
              hasActiveFilters={hasActiveFilters}
              onClearFilters={clearFilters}
            />

            {filteredEvents.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-10 text-center">
                <p className="text-sm text-slate-400">No matching events found.</p>
              </div>
            ) : (
              <section aria-label="Events" className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredEvents.map((event) => {
                  const inputId = `tickets-${event.id}`;
                  const seatsInputId = `add-seats-${event.id}`;
                  const bookable = isEventBookable(event);
                  const statusBadge = getEventStatusBadge(event);
                  const isEditing = editingEventId === event.id;
                  const seatsBadgeClass =
                    event.seatsAvailable <= 0
                      ? "text-rose-300 bg-rose-500/10 border-rose-500/30"
                      : event.seatsAvailable <= 10
                        ? "text-amber-300 bg-amber-500/10 border-amber-500/30"
                        : "text-emerald-300 bg-emerald-500/10 border-emerald-500/30";

                  return (
                    <article
                      key={event.id}
                      className="rounded-2xl border border-slate-800/90 bg-gradient-to-b from-slate-900/95 to-slate-900/70 p-5 shadow-xl shadow-black/25 hover:border-indigo-500/40 transition flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="rounded-md bg-slate-800/90 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                            {event.eventCode}
                          </span>
                          <div className="flex items-center gap-2">
                            {statusBadge && (
                              <span className="rounded-full bg-rose-950/80 border border-rose-500/40 px-2.5 py-0.5 text-[11px] font-semibold text-rose-200">
                                {statusBadge}
                              </span>
                            )}
                            <span className="rounded-full border border-indigo-500/30 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-indigo-300">
                              {event.category}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <h2 className="text-xl font-bold tracking-tight text-white">
                            {event.name}
                          </h2>
                          <p className="text-sm text-slate-300 flex items-center gap-1.5">
                            <svg
                              aria-hidden="true"
                              className="h-4 w-4 text-slate-400 shrink-0"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                            >
                              <path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10Z" />
                              <circle cx="12" cy="11" r="2" />
                            </svg>
                            <span>{event.venue}</span>
                          </p>
                          <p className="text-xs text-slate-400 flex items-center gap-1.5">
                            <svg
                              aria-hidden="true"
                              className="h-3.5 w-3.5 text-slate-500 shrink-0"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                            >
                              <rect x="3" y="4" width="18" height="18" rx="2" />
                              <path d="M16 2v4M8 2v4M3 10h18" />
                            </svg>
                            <span>{formatEventDate(event.startsAt)}</span>
                          </p>
                        </div>

                        <div className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/75 px-3.5 py-2.5">
                          <span className="text-lg font-bold text-white">₹{event.ticketPrice}</span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${seatsBadgeClass}`}
                          >
                            {event.seatsAvailable} seats left
                          </span>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
                          <label htmlFor={inputId} className="text-xs font-medium text-slate-300 flex items-center gap-2">
                            <span>Tickets</span>
                            <input
                              id={inputId}
                              type="number"
                              min={1}
                              value={getTicketCount(event.id)}
                              onChange={(e) => handleTicketChange(event.id, e.target.value)}
                              className="w-20 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
                            />
                          </label>
                          <button
                            type="button"
                            disabled={!bookable}
                            onClick={() => handleBookTickets(event)}
                            className="rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-950/40 cursor-pointer transition"
                          >
                            Book Tickets
                          </button>
                        </div>

                        {currentUser?.role === "ADMIN" && (
                          <div className="rounded-xl border border-slate-800/90 bg-slate-950/60 p-3 space-y-2.5 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <label htmlFor={seatsInputId} className="text-slate-300 flex items-center gap-1.5">
                                <span>Add Seats</span>
                                <input
                                  id={seatsInputId}
                                  type="number"
                                  min={1}
                                  value={getSeatAddition(event.id)}
                                  onChange={(e) => handleSeatAdditionChange(event.id, e.target.value)}
                                  className="w-16 rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100"
                                />
                              </label>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleAddSeats(event.id)}
                                  className="rounded-md bg-amber-600 hover:bg-amber-500 px-2.5 py-1 font-semibold text-white cursor-pointer transition"
                                >
                                  Add Seats
                                </button>
                                <button
                                  type="button"
                                  onClick={() => (isEditing ? setEditingEventId(null) : startEditingEvent(event))}
                                  className="rounded-md bg-slate-700 hover:bg-slate-600 px-2.5 py-1 font-semibold text-white cursor-pointer transition"
                                >
                                  {isEditing ? "Cancel Edit" : "Edit"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteEvent(event.id)}
                                  className="rounded-md bg-rose-700 hover:bg-rose-600 px-2.5 py-1 font-semibold text-white cursor-pointer transition"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                            {isEditing && (
                              <form
                                onSubmit={(e) => handleSaveEventEdit(e, event.id)}
                                className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2.5 border-t border-slate-800"
                              >
                                <input
                                  type="text"
                                  aria-label="Edit Event Code"
                                  value={editEventCode}
                                  onChange={(e) => setEditEventCode(e.target.value)}
                                  className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                                />
                                <input
                                  type="text"
                                  aria-label="Edit Event Name"
                                  value={editName}
                                  onChange={(e) => setEditName(e.target.value)}
                                  className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                                />
                                <input
                                  type="text"
                                  aria-label="Edit Event Venue"
                                  value={editVenue}
                                  onChange={(e) => setEditVenue(e.target.value)}
                                  className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                                />
                                <input
                                  type="text"
                                  aria-label="Edit Event Category"
                                  value={editCategory}
                                  onChange={(e) => setEditCategory(e.target.value)}
                                  className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                                />
                                <input
                                  type="text"
                                  aria-label="Edit Starts At"
                                  value={editStartsAt}
                                  onChange={(e) => setEditStartsAt(e.target.value)}
                                  className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 sm:col-span-2"
                                />
                                <input
                                  type="number"
                                  min={0}
                                  aria-label="Edit Ticket Price"
                                  value={editTicketPrice}
                                  onChange={(e) => setEditTicketPrice(e.target.value)}
                                  className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                                />
                                <input
                                  type="number"
                                  min={0}
                                  aria-label="Edit Seats Available"
                                  value={editSeatsAvailable}
                                  onChange={(e) => setEditSeatsAvailable(e.target.value)}
                                  className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                                />
                                <button
                                  type="submit"
                                  className="rounded-md bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 font-semibold text-white cursor-pointer sm:col-span-2 transition"
                                >
                                  Save Changes
                                </button>
                              </form>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </section>
            )}
          </div>
        )}

        {(activeTab === "all" || activeTab === "bookings") && (
          <section aria-label="My Bookings" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold tracking-tight text-white">My Bookings</h2>
              <span className="text-xs text-slate-400">{bookings.length} total</span>
            </div>
            {bookings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-8 text-center">
                <p className="text-sm text-slate-400">No bookings yet.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {bookings.map((booking) => {
                  const matchedEvent = events.find((item) => item.id === booking.eventId);
                  const statusTone =
                    booking.status === "cancelled"
                      ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
                      : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";

                  return (
                    <div
                      key={booking.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/90 bg-slate-900/75 px-5 py-4 shadow-md shadow-black/20 hover:border-slate-700 transition text-sm"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-white">Booking #{booking.id}</span>
                          {matchedEvent && (
                            <span className="text-indigo-300 font-medium">— {matchedEvent.name}</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400">
                          {booking.tickets} tickets · ₹{booking.totalPrice}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${statusTone}`}
                        >
                          {booking.status}
                        </span>
                        {isBookingCancellable(booking, events) && (
                          <button
                            type="button"
                            onClick={() => handleCancelBooking(booking)}
                            className="rounded-lg border border-rose-500/40 bg-rose-950/50 hover:bg-rose-900/60 px-3 py-1.5 text-xs font-semibold text-rose-200 cursor-pointer transition"
                          >
                            Cancel Booking
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
