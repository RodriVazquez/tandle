// Ayuda debajo de un campo que aparece sólo cuando hace falta (por ejemplo, mientras se escribe),
// abriéndose y cerrándose con suavidad.
export default function FieldHint({ open, id, children }) {
  return (
    <div data-open={open || undefined} className="tm-reveal">
      <div className="min-h-0 overflow-hidden">
        <p id={id} className="pt-2 text-sm text-text-muted">
          {children}
        </p>
      </div>
    </div>
  );
}
