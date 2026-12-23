const P: Record<string, string> = {
  truck: "M3 7h11v8H3zM14 10h4l3 3v2h-7zM7 18a2 2 0 100-4 2 2 0 000 4zM17 18a2 2 0 100-4 2 2 0 000 4z",
  shield: "M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6zM9 12l2 2 4-4",
  heart: "M12 20s-7-4.4-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.6-7 10-7 10z",
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  refresh: "M20 11a8 8 0 00-14-4M4 5v4h4M4 13a8 8 0 0014 4M20 19v-4h-4",
  leaf: "M5 19c0-8 5-13 15-14 0 10-5 15-13 15M5 19l8-8",
  gift: "M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0",
  bag: "M5 8h14l1 12H4zM9 8V6a3 3 0 016 0v2",
  box: "M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10",
  card: "M3 6h18v12H3zM3 10h18M7 15h4",
  check: "M12 21a9 9 0 100-18 9 9 0 000 18zM8 12l3 3 5-6",
  sparkle: "M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z",
  sun: "M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2",
  moon: "M20 14A8 8 0 1110 4a6.500 6.500 0 0010 10z",
  drop: "M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z",
  flame: "M12 21a6 6 0 006-6c0-4-3-5-4-9-3 2-4 4-4 6-1 0-2-1-2-2-1 1-2 3-2 5a6 6 0 006 6z",
  bolt: "M13 2L5 14h6l-1 8 8-12h-6z",
  globe: "M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  pin: "M12 21c-5-5-7-8-7-11a7 7 0 0114 0c0 3-2 6-7 11zM12 12a2 2 0 100-4 2 2 0 000 4z",
  phone: "M6 3h4l1 5-3 2a12 12 0 006 6l2-3 5 1v4a2 2 0 01-2 2A16 16 0 014 5a2 2 0 012-2z",
  mail: "M3 6h18v12H3zM3 7l9 7 9-7",
  chat: "M4 5h16v11H10l-5 4v-4H4z",
  lock: "M5 11h14v9H5zM8 11V8a4 4 0 018 0v3",
  tag: "M3 12V4h8l10 10-7 7zM7.500 8.500h.01",
  percent: "M6 18L18 6M7.500 9a1.500 1.500 0 100-3 1.500 1.500 0 000 3zM16.500 18a1.500 1.500 0 100-3 1.500 1.500 0 000 3z",
  medal: "M12 21a6 6 0 100-12 6 6 0 000 12zM8 10L5 3h4l3 6M16 10l3-7h-4l-3 6",
  coffee: "M4 9h13v6a5 5 0 01-5 5H9a5 5 0 01-5-5zM17 10h2a2 2 0 010 5h-2M8 3v3M12 3v3",
  home: "M3 11l9-8 9 8M6 9v11h12V9M10 20v-6h4v6",
  camera: "M3 8h4l2-3h6l2 3h4v11H3zM12 17a4 4 0 100-8 4 4 0 000 8z",
  music: "M9 18V5l11-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zM20 16a3 3 0 11-6 0 3 3 0 016 0z",
  scissors: "M6 9a3 3 0 100-6 3 3 0 000 6zM6 21a3 3 0 100-6 3 3 0 000 6zM8.500 8L20 19M8.500 16L20 5",
  smile: "M12 21a9 9 0 100-18 9 9 0 000 18zM8 14c2 3 6 3 8 0M9 9h.01M15 9h.01",
  users: "M9 11a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM2 20c0-4 3-6 7-6s7 2 7 6M16 4a3.500 3.500 0 010 7M18 14c3 .6 4 3 4 6",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  wrench: "M20 7a5 5 0 01-7 5L6 20l-3-3 8-7a5 5 0 016-6l-3 3 1 2 2 1z",
  clock: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2",
};
export function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={P[name] ?? P.star} />
    </svg>
  );
}
export const ICON_NAMES = Object.keys(P);
