// Las cuatro pestañas de la app y sus iconos. Las usan la barra inferior (celular) y la barra
// superior (tablet y escritorio), así las dos muestran siempre lo mismo.
const ICON_PATHS = {
  discover: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z", "M15.5 8.5l-2 5-5 2 2-5z"],
  friends: [
    "M12.2 9a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 0 1 6.4 0Z",
    "M3.5 19c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5",
    "M19.5 9.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z",
    "M16 14c3 0 5 1.8 5 4.8",
  ],
  practice: [
    "M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z",
  ],
  profile: ["M15.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z", "M5 20c0-4 3-6.5 7-6.5s7 2.5 7 6.5"],
  admin: ["M12 3 5 6v5.5c0 4.4 3 8.2 7 9.5 4-1.3 7-5.1 7-9.5V6l-7-3Z", "m9 12 2 2 4-4"],
};

// Pestaña extra de la barra superior, sólo para administradores.
export const ADMIN_TAB = { to: "/admin", key: "nav.admin", icon: "admin" };

export const TABS = [
  { to: "/descubrir", key: "nav.discover", icon: "discover" },
  { to: "/amigos", key: "nav.friends", icon: "friends" },
  { to: "/practicar", key: "nav.practice", icon: "practice" },
  { to: "/perfil", key: "nav.profile", icon: "profile" },
];

export default function TabIcon({ name, className = "h-6 w-6" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ICON_PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
