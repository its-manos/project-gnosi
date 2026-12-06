import AsyncStorage from "@react-native-async-storage/async-storage";
import type { HangmanKeyboardLayout } from "../games/hangman/engine";

export const HANGMAN_KEYBOARD_LAYOUT_KEY = "@gnosi/hangman-keyboard-layout-v1";
export const HANGMAN_KEYBOARD_LAYOUT_DEFAULT: HangmanKeyboardLayout = "qwerty";

type Storage = Pick<typeof AsyncStorage, "getItem" | "setItem">;

const validLayout = (value: unknown): value is HangmanKeyboardLayout => value === "qwerty" || value === "alphabet";

/** Device-only Hangman keyboard preference. Never enters learning progress or sync. */
export class HangmanKeyboardLayoutStore {
  private layout: HangmanKeyboardLayout = HANGMAN_KEYBOARD_LAYOUT_DEFAULT;
  private listeners = new Set<() => void>();
  private loading: Promise<void> | null = null;
  private loaded = false;
  private revision = 0;
  private writes: Promise<void> = Promise.resolve();

  constructor(private storage: Storage) {}

  getSnapshot = () => this.layout;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  private update(next: HangmanKeyboardLayout) {
    if (next === this.layout) return;
    this.layout = next;
    for (const listener of this.listeners) listener();
  }

  load(): Promise<void> {
    if (this.loaded) return Promise.resolve();
    if (this.loading) return this.loading;
    const startRevision = this.revision;
    this.loading = (async () => {
      try {
        const raw = await this.storage.getItem(HANGMAN_KEYBOARD_LAYOUT_KEY);
        // A switch made while storage was still loading wins over the stored value.
        if (raw !== null && this.revision === startRevision && validLayout(raw)) this.update(raw);
      } catch {
        // A missing or unreadable preference keeps the default layout.
      } finally {
        this.loaded = true;
      }
    })().finally(() => { this.loading = null; });
    return this.loading;
  }

  set = (next: HangmanKeyboardLayout) => {
    if (next === this.layout) return;
    this.revision += 1;
    this.update(next);
    // Serialize writes so rapid switches persist in tap order.
    const write = this.writes.then(() => this.storage.setItem(HANGMAN_KEYBOARD_LAYOUT_KEY, next));
    this.writes = write.catch(() => {});
  };
}

export const hangmanKeyboardLayout = new HangmanKeyboardLayoutStore(AsyncStorage);
void hangmanKeyboardLayout.load();
