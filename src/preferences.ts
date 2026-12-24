export const themes = ["midnight", "porcelain", "aurora"] as const;
export type Theme = typeof themes[number];
export type Mode = "human" | "agent";

export function isTheme(value: string | null): value is Theme {
  return themes.some(theme => theme === value);
}

export class Preferences {
  private warned = false;

  constructor(
    private readonly storage: () => Pick<Storage, "getItem" | "setItem">,
    private readonly notify: (message: string) => void
  ) {}

  read(key: string): string | null {
    try {
      return this.storage().getItem(`microsoftic.${key}`);
    } catch {
      this.warn();
      return null;
    }
  }

  write(key: string, value: string): void {
    try {
      this.storage().setItem(`microsoftic.${key}`, value);
    } catch {
      this.warn();
    }
  }

  private warn(): void {
    if (this.warned) return;
    this.warned = true;
    this.notify("Browser storage is unavailable. Preferences work here but won't be saved.");
  }
}
