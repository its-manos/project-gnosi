import AsyncStorage from "@react-native-async-storage/async-storage";
import type { HangmanKeyboardLayout } from "../games/hangman/engine";

export const HANGMAN_KEYBOARD_LAYOUT_KEY = "@gnosi/hangman-keyboard-layout-v1";
export const HANGMAN_KEYBOARD_LAYOUT_DEFAULT: HangmanKeyboardLayout = "keyboard";

type Storage = Pick<typeof AsyncStorage, "getItem" | "setItem">;

const isLayout = (value: unknown): value is HangmanKeyboardLayout => value === "keyboard" || value === "alphabetical";

/** Device-only Hangman preference. Never part of learning progress or sync. */
export class HangmanKeyboardLayoutStore {
  private layout = HANGMAN_KEYBOARD_LAYOUT_DEFAULT;
  private chosen = false;
  private listeners = new Set<() => void>();
  private writes: Promise<void> = Promise.resolve();

  constructor(private storage: Storage) {}

  get = () => this.layout;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  private update(next: HangmanKeyboardLayout) {
    if (next === this.layout) return;
    this.layout = next;
    for (const listener of this.listeners) listener();
  }

  async load(): Promise<void> {
    try {
      const raw = await this.storage.getItem(HANGMAN_KEYBOARD_LAYOUT_KEY);
      // A switch made while the read was pending wins over the stored value.
      if (!this.chosen && isLayout(raw)) this.update(raw);
    } catch {
      // A missing or unreadable preference keeps the default layout.
    }
  }

  set = (next: HangmanKeyboardLayout) => {
    if (next === this.layout) return;
    this.chosen = true;
    this.update(next);
    // Serialize writes so rapid switches persist in order.
    const write = this.writes.then(() => this.storage.setItem(HANGMAN_KEYBOARD_LAYOUT_KEY, next));
    this.writes = write.catch(() => {});
  };
}

export const hangmanKeyboardLayout = new HangmanKeyboardLayoutStore(AsyncStorage);
void hangmanKeyboardLayout.load();
