// Cartita suelta: flota (`tilt` lleva el giro y la flotación) y, al pasar el mouse, se corre y gira
// un poco. El movimiento del hover va en el contenedor y la flotación en la imagen, así no se pisan.
export default function LooseLetter({
  src,
  tilt,
  className = "",
  hover = "hover:-translate-y-2 hover:rotate-4",
}) {
  return (
    <div
      aria-hidden="true"
      className={`absolute transition duration-300 ease-smooth ${hover} ${className}`}
    >
      <img src={src} alt="" className={`pointer-events-none w-full ${tilt}`} />
    </div>
  );
}
