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
import { filterEvents } from "./utils/filterEvents";

export type { BookingItem, EventItem };

const DEFAULT_STARTS_AT = "2027-03-10T18:00:00.000Z";
const AUTH_TOKEN_KEY = "authToken";
const AUTH_USER_KEY = "authUser";

function loadStoredAuth(): { token: string | null; user: AuthUser | null } {
  try {
    const storedToken = localStorage.getItem(AUTH_TOKEN_KEY);
    const rawUser = localStorage.getItem(AUTH_USER_KEY);
    if (!storedToken || !rawUser) {
      return { token: null, user: null };
    }
    const parsedUser = JSON.parse(rawUser) as AuthUser;
    if (!parsedUser || typeof parsedUser.id !== "number") {
      return { token: null, user: null };
    }
    return { token: storedToken, user: parsedUser };
  } catch {
    return { token: null, user: null };
  }
}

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
      localStorage.setItem(AUTH_TOKEN_KEY, res.token);
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(res.user));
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
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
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

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight">Event Ticket Booking</h1>
            <div role="tablist" aria-label="Navigation" className="flex items-center gap-2">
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
                  className={`rounded-lg px-3 py-1 text-xs font-medium cursor-pointer transition ${
                    activeTab === tabKey
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-900 text-slate-300 border border-slate-700 hover:bg-slate-800"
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
                <span className="text-sm text-emerald-300">
                  {currentUser.email} ({currentUser.role})
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-200 cursor-pointer"
                >
                  Log out
                </button>
              </>
            ) : (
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
            )}
          </div>
        </div>

        {!currentUser && (
          <section
            aria-label="Authentication"
            className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-xl border border-slate-800 bg-slate-900 p-4"
          >
          <form onSubmit={handleLogin} className="space-y-3">
            <h2 className="text-base font-semibold">Login</h2>
            <label className="text-xs text-slate-300 block space-y-1">
              <span>Login Email</span>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-300 block space-y-1">
              <span>Login Password</span>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100"
              />
            </label>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3.5 py-1.5 text-sm font-medium text-white cursor-pointer"
            >
              Log in
            </button>
          </form>

          <form onSubmit={handleRegister} className="space-y-3">
            <h2 className="text-base font-semibold">Register</h2>
            <label className="text-xs text-slate-300 block space-y-1">
              <span>Register Name</span>
              <input
                type="text"
                value={registerName}
                onChange={(e) => setRegisterName(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-300 block space-y-1">
              <span>Register Email</span>
              <input
                type="email"
                value={registerEmail}
                onChange={(e) => setRegisterEmail(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-300 block space-y-1">
              <span>Register Password</span>
              <input
                type="password"
                value={registerPassword}
                onChange={(e) => setRegisterPassword(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100"
              />
            </label>
            <button
              type="submit"
              className="rounded-lg bg-slate-700 hover:bg-slate-600 px-3.5 py-1.5 text-sm font-medium text-white cursor-pointer"
            >
              Register
            </button>
          </form>
        </section>
        )}

        {loading && <p className="text-slate-400">Loading events...</p>}
        {error && (
          <p role="alert" className="text-rose-400">
            {error}
          </p>
        )}
        {bookingMessage && <p className="text-emerald-400">{bookingMessage}</p>}

        {currentUser?.role === "ADMIN" && (
          <section
            aria-label="Create Event"
            className="rounded-xl border border-slate-800 bg-slate-900 p-4 space-y-4"
          >
          <h2 className="text-lg font-semibold">Create Event</h2>
          <form onSubmit={handleCreateEvent} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            <label className="text-xs text-slate-300 space-y-1">
              <span>Event Code</span>
              <input
                type="text"
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Event Name</span>
              <input
                type="text"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Venue</span>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Category</span>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Ticket Price</span>
              <input
                type="number"
                min={0}
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-300 space-y-1">
              <span>Total Seats</span>
              <input
                type="number"
                min={1}
                value={totalSeats}
                onChange={(e) => setTotalSeats(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-300 space-y-1 sm:col-span-2">
              <span>Starts At</span>
              <input
                type="text"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100"
              />
            </label>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-sm font-medium text-white cursor-pointer"
              >
                Create Event
              </button>
            </div>
          </form>
        </section>
        )}

        {!loading && !error && (activeTab === "all" || activeTab === "events") && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <label
                htmlFor="event-search"
                className="text-xs text-slate-300 flex flex-col gap-1"
              >
                <span>Search events</span>
                <input
                  id="event-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Name, venue, category, or code"
                  className="w-56 rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500"
                />
              </label>

              <label
                htmlFor="filter-category"
                className="text-xs text-slate-300 flex flex-col gap-1"
              >
                <span>Filter Category</span>
                <select
                  id="filter-category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100"
                >
                  <option value="">All Categories</option>
                  {availableCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label
                htmlFor="filter-max-price"
                className="text-xs text-slate-300 flex flex-col gap-1"
              >
                <span>Max Price</span>
                <input
                  id="filter-max-price"
                  type="number"
                  min={0}
                  value={maxPriceFilter}
                  onChange={(e) => setMaxPriceFilter(e.target.value)}
                  placeholder="Any"
                  className="w-28 rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100"
                />
              </label>

              <label
                htmlFor="filter-from-date"
                className="text-xs text-slate-300 flex flex-col gap-1"
              >
                <span>From Date</span>
                <input
                  id="filter-from-date"
                  type="date"
                  value={fromDateFilter}
                  onChange={(e) => setFromDateFilter(e.target.value)}
                  className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100"
                />
              </label>

              <label
                htmlFor="filter-to-date"
                className="text-xs text-slate-300 flex flex-col gap-1"
              >
                <span>To Date</span>
                <input
                  id="filter-to-date"
                  type="date"
                  value={toDateFilter}
                  onChange={(e) => setToDateFilter(e.target.value)}
                  className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100"
                />
              </label>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs text-slate-200 cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
            </div>

            {filteredEvents.length === 0 ? (
              <p className="text-sm text-slate-400">No matching events found.</p>
            ) : (
              <section aria-label="Events" className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredEvents.map((event) => {
                  const inputId = `tickets-${event.id}`;
                  const seatsInputId = `add-seats-${event.id}`;
                  const bookable = isEventBookable(event);
                  const statusBadge = getEventStatusBadge(event);
                  const isEditing = editingEventId === event.id;
                  return (
                    <article
                      key={event.id}
                      className="rounded-xl border border-slate-800 bg-slate-900 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>{event.eventCode}</span>
                        <div className="flex items-center gap-2">
                          {statusBadge && (
                            <span className="rounded bg-rose-950/70 border border-rose-500/40 px-2 py-0.5 text-[11px] font-medium text-rose-200">
                              {statusBadge}
                            </span>
                          )}
                          <span className="uppercase">{event.category}</span>
                        </div>
                      </div>
                      <h2 className="text-lg font-semibold">{event.name}</h2>
                      <p className="text-sm text-slate-300">{event.venue}</p>
                      <p className="text-xs text-slate-400">{formatEventDate(event.startsAt)}</p>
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
                          disabled={!bookable}
                          onClick={() => handleBookTickets(event)}
                          className="rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed px-3 py-1.5 text-sm font-medium text-white cursor-pointer"
                        >
                          Book Tickets
                        </button>
                      </div>
                      {currentUser?.role === "ADMIN" && (
                        <div className="space-y-2 pt-2 border-t border-slate-800/80 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <label htmlFor={seatsInputId} className="text-slate-300 flex items-center gap-1.5">
                              <span>Add Seats</span>
                              <input
                                id={seatsInputId}
                                type="number"
                                min={1}
                                value={getSeatAddition(event.id)}
                                onChange={(e) => handleSeatAdditionChange(event.id, e.target.value)}
                                className="w-16 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100"
                              />
                            </label>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleAddSeats(event.id)}
                                className="rounded bg-amber-600 hover:bg-amber-500 px-2.5 py-1 font-medium text-white cursor-pointer"
                              >
                                Add Seats
                              </button>
                              <button
                                type="button"
                                onClick={() => (isEditing ? setEditingEventId(null) : startEditingEvent(event))}
                                className="rounded bg-slate-700 hover:bg-slate-600 px-2.5 py-1 font-medium text-white cursor-pointer"
                              >
                                {isEditing ? "Cancel Edit" : "Edit"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteEvent(event.id)}
                                className="rounded bg-rose-700 hover:bg-rose-600 px-2.5 py-1 font-medium text-white cursor-pointer"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                          {isEditing && (
                            <form
                              onSubmit={(e) => handleSaveEventEdit(e, event.id)}
                              className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-800"
                            >
                              <input
                                type="text"
                                aria-label="Edit Event Code"
                                value={editEventCode}
                                onChange={(e) => setEditEventCode(e.target.value)}
                                className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
                              />
                              <input
                                type="text"
                                aria-label="Edit Event Name"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
                              />
                              <input
                                type="text"
                                aria-label="Edit Event Venue"
                                value={editVenue}
                                onChange={(e) => setEditVenue(e.target.value)}
                                className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
                              />
                              <input
                                type="text"
                                aria-label="Edit Event Category"
                                value={editCategory}
                                onChange={(e) => setEditCategory(e.target.value)}
                                className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
                              />
                              <input
                                type="text"
                                aria-label="Edit Starts At"
                                value={editStartsAt}
                                onChange={(e) => setEditStartsAt(e.target.value)}
                                className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 sm:col-span-2"
                              />
                              <input
                                type="number"
                                min={0}
                                aria-label="Edit Ticket Price"
                                value={editTicketPrice}
                                onChange={(e) => setEditTicketPrice(e.target.value)}
                                className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
                              />
                              <input
                                type="number"
                                min={0}
                                aria-label="Edit Seats Available"
                                value={editSeatsAvailable}
                                onChange={(e) => setEditSeatsAvailable(e.target.value)}
                                className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
                              />
                              <button
                                type="submit"
                                className="rounded bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1 font-medium text-white cursor-pointer"
                              >
                                Save Changes
                              </button>
                            </form>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </section>
            )}
          </div>
        )}

        {(activeTab === "all" || activeTab === "bookings") && (
        <section aria-label="My Bookings" className="space-y-3">
          <h2 className="text-xl font-semibold">My Bookings</h2>
          {bookings.length === 0 ? (
            <p className="text-sm text-slate-400">No bookings yet.</p>
          ) : (
            <div className="space-y-2">
              {bookings.map((booking) => {
                const matchedEvent = events.find((item) => item.id === booking.eventId);
                return (
                <div
                  key={booking.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-900 px-4 py-3 text-sm"
                >
                  <div>
                    <span className="font-medium">Booking #{booking.id}</span>
                    {matchedEvent && (
                      <span className="text-slate-200"> — {matchedEvent.name}</span>
                    )}{" "}
                    <span className="text-slate-400">
                      ({booking.tickets} tickets · ₹{booking.totalPrice})
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="capitalize">{booking.status}</span>
                    {isBookingCancellable(booking, events) && (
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
