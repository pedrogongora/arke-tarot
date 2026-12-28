export interface CanvasColors {
  primary: string;
  surface: string;
  background: string;
  accent: string;
  border: string;
}

let cached: { key: string; colors: CanvasColors } | null = null;

/** Theme tokens for canvas drawing. Cheap to call every frame: re-read only when the theme changes. */
export function getCanvasColors(): CanvasColors {
  const root = document.documentElement;
  const key = `${root.dataset.theme}/${root.dataset.palette}`;
  if (cached?.key !== key) {
    const style = getComputedStyle(root);
    const token = (name: string) => style.getPropertyValue(name).trim();
    cached = {
      key,
      colors: {
        primary: token('--primary'),
        surface: token('--surface'),
        background: token('--background'),
        accent: token('--accent'),
        border: token('--border'),
      },
    };
  }
  return cached.colors;
}
