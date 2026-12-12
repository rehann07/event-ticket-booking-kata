import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "./App";

describe("Event Ticket Booking Frontend", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("fetches and displays available events from GET /api/events", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => [
        {
          id: 1,
          eventCode: "EVT-SOL-101",
          name: "Solapur Tech Summit",
          venue: "Convention Hall",
          category: "conference",
          startsAt: "2027-02-15T10:00:00.000Z",
          ticketPrice: 500,
          seatsAvailable: 45,
        },
      ],
    } as Response);

    render(<App />);

    expect(await screen.findByText("Solapur Tech Summit")).toBeInTheDocument();
    expect(screen.getByText(/EVT-SOL-101/)).toBeInTheDocument();
    expect(screen.getByText(/45 seats left/i)).toBeInTheDocument();
  });
});
