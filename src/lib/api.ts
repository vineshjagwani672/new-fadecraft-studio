export function apiUrl(path: string): string {
  const base = import.meta.env.VITE_API_BASE;
  const cleanBase = typeof base === "string" ? base.trim().replace(/\/$/, "") : "";
  const cleanPath = path.startsWith("/") ? path : `/${path}`;

  return `${cleanBase}${cleanPath}`;
}
