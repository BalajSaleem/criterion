import assert from "node:assert/strict";
import test from "node:test";
import { postRequestBodySchema } from "../../app/(chat)/api/chat/schema";
import { getLocalTimeContext, validateTimeZone } from "../../lib/ai/local-time";

test("formats summer and winter DST correctly", () => {
  const summer = getLocalTimeContext(
    new Date("2026-07-01T12:30:45.000Z"),
    "America/New_York"
  );
  assert.equal(summer.timeZone, "America/New_York");
  assert.equal(summer.localDateTime, "2026-07-01 08:30:45");

  const winter = getLocalTimeContext(
    new Date("2026-01-15T12:30:45.000Z"),
    "America/New_York"
  );
  assert.equal(winter.localDateTime, "2026-01-15 07:30:45");
});

test("handles midnight rollover deterministically", () => {
  const context = getLocalTimeContext(
    new Date("2026-12-30T23:15:00.000Z"),
    "Asia/Tokyo"
  );

  assert.equal(context.localDateTime, "2026-12-31 08:15:00");
  assert.equal(context.utcDateTime, "2026-12-30T23:15:00.000Z");
});

test("falls back explicitly when the browser zone is missing or invalid", () => {
  const instant = new Date("2026-12-30T17:05:16.783Z");

  for (const zone of [undefined, null, "Mars/Olympus_Mons", "UTC+99"]) {
    const context = getLocalTimeContext(instant, zone);
    assert.equal(context.utcDateTime, "2026-12-30T17:05:16.783Z");
    assert.equal(context.timeZone, "unknown");
    assert.equal(context.localDateTime, "unknown");
  }
});

test("validates IANA zones and rejects offsets", () => {
  assert.equal(validateTimeZone("Europe/Bratislava"), "Europe/Bratislava");
  assert.equal(validateTimeZone("+05:30"), undefined);
});

test("untrusted timezone values cannot change or break chat parsing", () => {
  const base = {
    id: "123e4567-e89b-12d3-a456-426614174000",
    message: {
      id: "123e4567-e89b-12d3-a456-426614174001",
      role: "user",
      parts: [{ type: "text", text: "What time is it?" }],
    },
    selectedChatModel: "chat-model",
    selectedVisibilityType: "private",
  };
  const instant = new Date("2026-12-30T17:05:16.783Z");

  for (const zone of [
    42,
    { toString: () => "America/New_York" },
    "x".repeat(10_000),
    "UTC+99",
  ]) {
    const parsed = postRequestBodySchema.parse({ ...base, timeZone: zone });
    const context = getLocalTimeContext(instant, parsed.timeZone);
    assert.equal(context.timeZone, "unknown");
    assert.equal(context.localDateTime, "unknown");
  }

  assert.doesNotThrow(() => postRequestBodySchema.parse(base));
});
