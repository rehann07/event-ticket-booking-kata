import "@testing-library/jest-dom/vitest";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";

const sampleEvent = {
  id: 1,
  eventCode: "EVT-SOL-101",
  name: "Solapur Tech Summit",
  venue: "Convention Hall",
  category: "conference",
  startsAt: "2027-02-15T10:00:00.000Z",
  ticketPrice: 500,
  seatsAvailable: 45,
};

function mockJsonResponse(data: unknown, ok = true) {
  return {
    ok,
    json: async () => data,
  } as Response;
}

describe("Event Ticket Booking Frontend", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("fetches and displays available events from GET /api/events", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse([sampleEvent]))
      .mockResolvedValueOnce(mockJsonResponse([]));

    render(<App />);

    expect(await screen.findByText("Solapur Tech Summit")).toBeInTheDocument();
    expect(screen.getByText(/EVT-SOL-101/)).toBeInTheDocument();
    expect(screen.getByText(/45 seats left/i)).toBeInTheDocument();
  });

  it("submits a booking via POST /api/bookings and updates seats left", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse([sampleEvent]))
      .mockResolvedValueOnce(mockJsonResponse([]))
      .mockResolvedValueOnce(
        mockJsonResponse({
          id: 10,
          userId: 1,
          eventId: 1,
          tickets: 2,
          totalPrice: 1000,
          status: "confirmed",
        })
      );

    render(<App />);

    await screen.findByText("Solapur Tech Summit");

    const ticketsInput = screen.getByLabelText(/tickets/i);
    await user.clear(ticketsInput);
    await user.type(ticketsInput, "2");
    await user.click(screen.getByRole("button", { name: /book tickets/i }));

    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringContaining("/api/bookings"),
      expect.objectContaining({
        method: "POST",
      })
    );
    expect(await screen.findByText(/43 seats left/i)).toBeInTheDocument();
    expect(screen.getByText(/booking #10 confirmed/i)).toBeInTheDocument();
  });

  it("displays bookings and cancels a booking via POST /api/bookings/:id/cancel", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse([sampleEvent]))
      .mockResolvedValueOnce(
        mockJsonResponse([
          {
            id: 22,
            userId: 1,
            eventId: 1,
            tickets: 3,
            totalPrice: 1500,
            status: "confirmed",
          },
        ])
      )
      .mockResolvedValueOnce(
        mockJsonResponse({
          id: 22,
          userId: 1,
          eventId: 1,
          tickets: 3,
          totalPrice: 1500,
          status: "cancelled",
        })
      );

    render(<App />);

    expect(await screen.findByText(/booking #22/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /cancel booking/i }));

    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringContaining("/api/bookings/22/cancel"),
      expect.objectContaining({
        method: "POST",
      })
    );
    expect(await screen.findByText(/^cancelled$/i)).toBeInTheDocument();
  });

  it("shows an alert error message when POST /api/bookings fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse([sampleEvent]))
      .mockResolvedValueOnce(mockJsonResponse([]))
      .mockResolvedValueOnce(
        mockJsonResponse(
          { error: "Requested tickets exceed seats available" },
          false
        )
      );

    render(<App />);

    await screen.findByText("Solapur Tech Summit");
    await user.click(screen.getByRole("button", { name: /book tickets/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/requested tickets exceed seats available/i);
  });

  it("filters events by search query and shows a no-matching-events message when none match", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse([sampleEvent]))
      .mockResolvedValueOnce(mockJsonResponse([]));

    render(<App />);

    await screen.findByText("Solapur Tech Summit");

    const searchInput = screen.getByRole("searchbox", { name: /search events/i });
    await user.type(searchInput, "concert");
    expect(screen.queryByText("Solapur Tech Summit")).not.toBeInTheDocument();
    expect(screen.getByText(/no matching events found/i)).toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, "conference");
    expect(screen.getByText("Solapur Tech Summit")).toBeInTheDocument();
  });

  it("creates a new event via POST /api/events and displays it in the list", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse([sampleEvent]))
      .mockResolvedValueOnce(mockJsonResponse([]))
      .mockResolvedValueOnce(
        mockJsonResponse(
          {
            id: 2,
            eventCode: "EVT-PUN-202",
            name: "Pune Dev Meetup",
            venue: "Tech Park",
            category: "meetup",
            startsAt: "2027-03-10T18:00:00.000Z",
            ticketPrice: 250,
            seatsAvailable: 60,
          },
          true
        )
      );

    render(<App />);

    await screen.findByText("Solapur Tech Summit");

    await user.type(screen.getByLabelText(/event code/i), "EVT-PUN-202");
    await user.type(screen.getByLabelText(/event name/i), "Pune Dev Meetup");
    await user.type(screen.getByLabelText(/venue/i), "Tech Park");
    await user.type(screen.getByLabelText(/category/i), "meetup");
    await user.clear(screen.getByLabelText(/ticket price/i));
    await user.type(screen.getByLabelText(/ticket price/i), "250");
    await user.clear(screen.getByLabelText(/total seats/i));
    await user.type(screen.getByLabelText(/total seats/i), "60");
    await user.click(screen.getByRole("button", { name: /create event/i }));

    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringContaining("/api/events"),
      expect.objectContaining({
        method: "POST",
      })
    );
    expect(await screen.findByText("Pune Dev Meetup")).toBeInTheDocument();
    expect(screen.getByText("EVT-PUN-202")).toBeInTheDocument();
  });

  it("disables Book Tickets when an event is sold out or has already started", async () => {
    const soldOutEvent = {
      ...sampleEvent,
      id: 10,
      eventCode: "EVT-SOLD-01",
      name: "Sold Out Gala",
      seatsAvailable: 0,
    };
    const pastEvent = {
      ...sampleEvent,
      id: 11,
      eventCode: "EVT-PAST-02",
      name: "Past Hackathon",
      startsAt: "2024-01-01T10:00:00.000Z",
      seatsAvailable: 20,
    };

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse([soldOutEvent, pastEvent]))
      .mockResolvedValueOnce(mockJsonResponse([]));

    render(<App />);

    await screen.findByText("Sold Out Gala");
    await screen.findByText("Past Hackathon");

    const bookButtons = screen.getAllByRole("button", { name: /book tickets/i });
    expect(bookButtons[0]).toBeDisabled();
    expect(bookButtons[1]).toBeDisabled();
  });

  it("logs in via POST /api/auth/login and calls POST /api/events/:id/add-seats for admin", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse([sampleEvent]))
      .mockResolvedValueOnce(mockJsonResponse([]))
      .mockResolvedValueOnce(
        mockJsonResponse({
          token: "jwt-admin-token",
          user: { id: 99, email: "admin@test.com", name: "Admin", role: "ADMIN" },
        })
      )
      .mockResolvedValueOnce(mockJsonResponse([sampleEvent]))
      .mockResolvedValueOnce(mockJsonResponse([]))
      .mockResolvedValueOnce(
        mockJsonResponse({
          ...sampleEvent,
          seatsAvailable: 95,
        })
      );

    render(<App />);

    await screen.findByText("Solapur Tech Summit");

    await user.type(screen.getByLabelText(/login email/i), "admin@test.com");
    await user.type(screen.getByLabelText(/login password/i), "Password123!");
    await user.click(screen.getByRole("button", { name: /^log in$/i }));

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/auth/login"),
      expect.objectContaining({ method: "POST" })
    );

    const addSeatsInput = await screen.findByLabelText(/add seats/i);
    await user.clear(addSeatsInput);
    await user.type(addSeatsInput, "50");
    await user.click(screen.getByRole("button", { name: /add seats/i }));

    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringContaining("/api/events/1/add-seats"),
      expect.objectContaining({ method: "POST" })
    );
    expect(await screen.findByText(/95 seats left/i)).toBeInTheDocument();
  });

  it("allows ADMIN to edit an event via PUT /api/events/:id", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse([sampleEvent]))
      .mockResolvedValueOnce(mockJsonResponse([]))
      .mockResolvedValueOnce(
        mockJsonResponse({
          token: "jwt-admin-token",
          user: { id: 99, email: "admin@test.com", name: "Admin", role: "ADMIN" },
        })
      )
      .mockResolvedValueOnce(mockJsonResponse([sampleEvent]))
      .mockResolvedValueOnce(mockJsonResponse([]))
      .mockResolvedValueOnce(
        mockJsonResponse({
          ...sampleEvent,
          name: "Solapur Tech Summit Pro",
          ticketPrice: 750,
        })
      );

    render(<App />);
    await screen.findByText("Solapur Tech Summit");

    await user.type(screen.getByLabelText(/login email/i), "admin@test.com");
    await user.type(screen.getByLabelText(/login password/i), "Password123!");
    await user.click(screen.getByRole("button", { name: /^log in$/i }));

    await user.click(await screen.findByRole("button", { name: /^edit$/i }));

    const editNameInput = screen.getByLabelText(/edit event name/i);
    await user.clear(editNameInput);
    await user.type(editNameInput, "Solapur Tech Summit Pro");

    const editPriceInput = screen.getByLabelText(/edit ticket price/i);
    await user.clear(editPriceInput);
    await user.type(editPriceInput, "750");

    await user.click(screen.getByRole("button", { name: /save changes/i }));

    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringContaining("/api/events/1"),
      expect.objectContaining({
        method: "PUT",
        headers: expect.objectContaining({
          Authorization: "Bearer jwt-admin-token",
        }),
      })
    );
    expect(await screen.findByText("Solapur Tech Summit Pro")).toBeInTheDocument();
    expect(screen.getByText(/₹750/)).toBeInTheDocument();
  });

  it("hides Cancel Booking for confirmed bookings whose event has already started", async () => {
    const pastEvent = {
      ...sampleEvent,
      id: 11,
      eventCode: "EVT-PAST-11",
      name: "Started Conference",
      startsAt: "2024-01-01T10:00:00.000Z",
    };

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse([sampleEvent, pastEvent]))
      .mockResolvedValueOnce(
        mockJsonResponse([
          {
            id: 31,
            userId: 1,
            eventId: 11,
            tickets: 1,
            totalPrice: 500,
            status: "confirmed",
          },
          {
            id: 32,
            userId: 1,
            eventId: 1,
            tickets: 2,
            totalPrice: 1000,
            status: "confirmed",
          },
        ])
      );

    render(<App />);

    expect(await screen.findByText(/booking #31/i)).toBeInTheDocument();
    expect(screen.getByText(/booking #32/i)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /cancel booking/i })).toHaveLength(1);
  });

  it("filters events by venue in the search input", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse([sampleEvent]))
      .mockResolvedValueOnce(mockJsonResponse([]));

    render(<App />);
    await screen.findByText("Solapur Tech Summit");

    await user.type(screen.getByRole("searchbox", { name: /search events/i }), "Convention Hall");
    expect(screen.getByText("Solapur Tech Summit")).toBeInTheDocument();
  });
});