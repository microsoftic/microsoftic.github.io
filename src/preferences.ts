export const themes = ["midnight", "porcelain", "aurora", "graphite", "glacier", "rose", "amethyst", "sunrise"] as const;
export type Theme = typeof themes[number];
export const themeDetails: Record<Theme, { name: string; description: string }> = {
  midnight: { name: "Midnight", description: "Deep blue. Clear focus." },
  porcelain: { name: "Porcelain", description: "Soft light. Open space." },
  aurora: { name: "Aurora", description: "Cyan light. Violet depth." },
  graphite: { name: "Graphite", description: "Quiet contrast. Pure clarity." },
  glacier: { name: "Glacier", description: "Ice blue. Fresh perspective." },
  rose: { name: "Rose", description: "A softer kind of energy." },
  amethyst: { name: "Amethyst", description: "Violet after dark." },
  sunrise: { name: "Sunrise", description: "Warm light. New possibilities." }
};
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
