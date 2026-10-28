import { useLocation } from "react-router";

// Envuelve el contenido de cada pantalla: al cambiar de ruta se vuelve a montar (key = ruta)
// y entra con la animación `page-in`. La barra inferior queda afuera y no se mueve.
export default function PageTransition({ children, className = "" }) {
  const { pathname } = useLocation();
  return (
    <div key={pathname} className={`animate-page-in ${className}`}>
      {children}
    </div>
  );
}
