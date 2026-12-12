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

const secondEvent = {
  id: 2,
  eventCode: "EVT-MUM-202",
  name: "Mumbai Jazz Night",
  venue: "Open Air Theatre",
  category: "concert",
  startsAt: "2027-03-10T18:00:00.000Z",
  ticketPrice: 800,
  seatsAvailable: 30,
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

  it("filters displayed events by name, category, or eventCode", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(mockJsonResponse([sampleEvent, secondEvent]))
      .mockResolvedValueOnce(mockJsonResponse([]));

    render(<App />);

    await screen.findByText("Solapur Tech Summit");
    expect(screen.getByText("Mumbai Jazz Night")).toBeInTheDocument();

    const searchInput = screen.getByRole("searchbox", { name: /search events/i });

    await user.type(searchInput, "jazz");
    expect(screen.getByText("Mumbai Jazz Night")).toBeInTheDocument();
    expect(screen.queryByText("Solapur Tech Summit")).not.toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, "conference");
    expect(screen.getByText("Solapur Tech Summit")).toBeInTheDocument();
    expect(screen.queryByText("Mumbai Jazz Night")).not.toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, "EVT-MUM-202");
    expect(screen.getByText("Mumbai Jazz Night")).toBeInTheDocument();
    expect(screen.queryByText("Solapur Tech Summit")).not.toBeInTheDocument();
  });
});
