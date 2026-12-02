/** Share image of a route (FR-49): `/` → `/og/home.png`, `/work/x` → `/og/work/x.png`. */
export function ogPath(route: string): string {
  const clean = route.replace(/[?#].*$/, '').replace(/\/$/, '');
  return clean ? `/og${clean}.png` : '/og/home.png';
}

export const OG_SIZE = { width: 1200, height: 630 } as const;
