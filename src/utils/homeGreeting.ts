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

/** Time left until the next daily quiz, which starts at Athens midnight. */
export function nextDailyLabel(hour: number, minute: number): string {
  const minutesLeft = Math.max(1, 24 * 60 - (hour * 60 + minute));
  if (minutesLeft < 60) return "Νέο κουίζ σε " + minutesLeft + (minutesLeft === 1 ? " λεπτό" : " λεπτά");
  const hoursLeft = Math.round(minutesLeft / 60);
  return "Νέο κουίζ σε " + hoursLeft + (hoursLeft === 1 ? " ώρα" : " ώρες");
}
