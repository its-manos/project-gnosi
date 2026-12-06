/** Pure helpers for Home's time-aware copy. Times are Europe/Athens, like the daily quiz. */

const athensClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Athens", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function athensTime(date: Date = new Date()): { hour: number; minute: number } {
  const parts = athensClock.formatToParts(date);
  const value = (type: string) => Number(parts.find(part => part.type === type)?.value ?? 0);
  return { hour: value("hour") % 24, minute: value("minute") };
}

/** Vocative of each player title (see playerTitle in gamification/rules). */
function titleVocative(level: number): string {
  return level >= 15 ? "Σοφέ" : level >= 10 ? "Ερευνητή" : level >= 5 ? "Εξερευνητή"
    : level >= 2 ? "Μαθητευόμενε" : "Αρχάριε";
}

/** "Καλημέρα, Εξερευνητή" from 04:00 to 11:59, "Καλησπέρα, …" otherwise. */
export function homeGreeting(hour: number, level: number | null): string {
  const salutation = hour >= 4 && hour < 12 ? "Καλημέρα" : "Καλησπέρα";
  return level === null ? salutation : salutation + ", " + titleVocative(level);
}
