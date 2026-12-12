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

describe("Event Ticket Booking Frontend", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("fetches and displays available events from GET /api/events", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => [sampleEvent],
    } as Response);

    render(<App />);

    expect(await screen.findByText("Solapur Tech Summit")).toBeInTheDocument();
    expect(screen.getByText(/EVT-SOL-101/)).toBeInTheDocument();
    expect(screen.getByText(/45 seats left/i)).toBeInTheDocument();
  });

  it("submits a booking via POST /api/bookings and updates seats left", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [sampleEvent],
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 10,
          userId: 1,
          eventId: 1,
          tickets: 2,
          totalPrice: 1000,
          status: "confirmed",
        }),
      } as Response);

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
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [sampleEvent],
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            id: 22,
            userId: 1,
            eventId: 1,
            tickets: 3,
            totalPrice: 1500,
            status: "confirmed",
          },
        ],
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 22,
          userId: 1,
          eventId: 1,
          tickets: 3,
          totalPrice: 1500,
          status: "cancelled",
        }),
      } as Response);

    render(<App />);

    expect(await screen.findByText(/booking #22/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /cancel booking/i }));

    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringContaining("/api/bookings/22/cancel"),
      expect.objectContaining({
        method: "POST",
      })
    );
    expect(await screen.findByText(/cancelled/i)).toBeInTheDocument();
  });
});
