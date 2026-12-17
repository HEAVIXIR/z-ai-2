export type CinematicHeroConfig = {
  backgroundImage?: string;
  backgroundPosition?: string;
  overlay?: number;
  title?: string;
  subtitle?: string;
  cards?: Array<{ id: string; eyebrow: string; title: string; image: string; href: string; visible?: boolean }>;
  metricsTitle?: string;
  showMetrics?: boolean;
  showSearch?: boolean;
};

export function parseCinematicHeroConfig(raw?: string | null): CinematicHeroConfig {
  if (!raw) return {};
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return value as CinematicHeroConfig;
  } catch {
    return {};
  }
}
