import { describe, expect, it } from "vite-plus/test";

import {
  deriveOutputTokensPerSecond,
  deriveSubagentElapsedMs,
  formatDuration,
} from "./orchestrationTiming.ts";

describe("deriveOutputTokensPerSecond", () => {
  it("divides output tokens by the turn's wall-clock seconds", () => {
    expect(
      deriveOutputTokensPerSecond({ outputTokens: 900, startedAtMs: 0, completedAtMs: 3_000 }),
    ).toBe(300);
  });

  it("is null when the count, either timestamp, or a positive duration is missing", () => {
    expect(
      deriveOutputTokensPerSecond({ outputTokens: 0, startedAtMs: 0, completedAtMs: 1_000 }),
    ).toBeNull();
    expect(
      deriveOutputTokensPerSecond({ outputTokens: 10, startedAtMs: null, completedAtMs: 1_000 }),
    ).toBeNull();
    expect(
      deriveOutputTokensPerSecond({ outputTokens: 10, startedAtMs: 1_000, completedAtMs: null }),
    ).toBeNull();
    expect(
      deriveOutputTokensPerSecond({ outputTokens: 10, startedAtMs: 1_000, completedAtMs: 1_000 }),
    ).toBeNull();
  });
});

describe("formatDuration", () => {
  it.each([
    [736_000, "12m 16s"],
    [3_660_000, "1h 1m 0s"],
  ])("formats %i milliseconds as %s", (durationMs, expected) => {
    expect(formatDuration(durationMs)).toBe(expected);
  });
});

describe("deriveSubagentElapsedMs", () => {
  const startedAt = "2026-09-21T12:00:00.000Z";
  const completedAt = "2026-09-21T12:00:10.000Z";
  const now = Date.parse("2026-09-21T13:00:00.000Z");
  it.each(["completed"] as const)(
    "does not count the age of %s work with unknown completion timing",
    (status) => {
      expect(deriveSubagentElapsedMs({ status, startedAt, completedAt: null }, now)).toBeNull();
      expect(deriveSubagentElapsedMs({ status, startedAt, completedAt }, now)).toBe(10_000);
    },
  );
  it("counts a resumed activation despite a stale previous completion timestamp", () => {
    expect(deriveSubagentElapsedMs({ status: "running", startedAt, completedAt }, now)).toBe(
      3_600_000,
    );
    expect(
      deriveSubagentElapsedMs({ status: "running", startedAt: null, completedAt: null }, now),
    ).toBeNull();
  });
});
