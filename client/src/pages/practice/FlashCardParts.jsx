// Piezas que comparten la tarjeta de repaso de celular y la de escritorio.

// De lo más fácil a lo más difícil, cada una con su punto de color. "Otra vez" (again) no se
// ofrece: la tarjeta no se repite el mismo día; el servidor lo sigue aceptando.
export const GRADES = [
  { value: "easy", dot: "bg-sage" },
  { value: "good", dot: "bg-mustard" },
  { value: "hard", dot: "bg-red" },
];

// La palabra subrayada dentro del ejemplo (si aparece tal cual, sin importar mayúsculas).
export function Example({ text, word, language }) {
  const at = text.toLowerCase().indexOf(word.toLowerCase());
  if (at < 0) {
    return <span lang={language}>{text}</span>;
  }
  return (
    <span lang={language}>
      {text.slice(0, at)}
      <span className="underline decoration-2 underline-offset-4">
        {text.slice(at, at + word.length)}
      </span>
      {text.slice(at + word.length)}
    </span>
  );
}

// Marcador de "guardar palabra": vacío, o relleno cuando ya está guardada.
export function SaveIcon({ filled }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6.5 4h11a1 1 0 0 1 1 1v15l-6.5-4-6.5 4V5a1 1 0 0 1 1-1Z" />
    </svg>
  );
}
