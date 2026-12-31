export type LocalTimeContext = {
  utcDateTime: string;
  timeZone: string;
  localDateTime: string;
};

const OFFSET_PREFIX = /^[+-]/;

export function validateTimeZone(timeZone: unknown) {
  if (
    typeof timeZone !== "string" ||
    !timeZone ||
    timeZone.length > 100 ||
    timeZone.includes(":") ||
    OFFSET_PREFIX.test(timeZone)
  ) {
    return;
  }

  try {
    const formatted = new Intl.DateTimeFormat("en-US", {
      timeZone,
    }).resolvedOptions().timeZone;

    return formatted || undefined;
  } catch {
    return;
  }
}

export function getLocalTimeContext(
  instant: Date,
  browserTimeZone: unknown
): LocalTimeContext {
  const utcDateTime = instant.toISOString();
  const timeZone = validateTimeZone(browserTimeZone);

  if (!timeZone) {
    return {
      utcDateTime,
      timeZone: "unknown",
      localDateTime: "unknown",
    };
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    calendar: "gregory",
    numberingSystem: "latn",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instant);

  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value])
  );

  return {
    utcDateTime,
    timeZone,
    localDateTime: `${values.year}-${values.month}-${values.day} ${values.hour}:${values.minute}:${values.second}`,
  };
}
