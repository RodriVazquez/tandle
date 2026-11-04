import { CHARACTERS } from "../../components/characters.js";
import { useI18n } from "../../i18n/index.jsx";
import { TEAM } from "./AboutTeam.jsx";

// Fondo de cada tarjeta, el mismo color que su tarjeta de arriba.
const TILE = { abril: "bg-lilac", rodrigo: "bg-mustard", eliana: "bg-sky" };

// Fotito de perfil con el marco de los avatares de la app (cuadrado redondeado, como Avatar "md").
// Mientras no haya foto (`photo` en TEAM), va el personaje de cada uno.
function TeamPhoto({ member }) {
  if (member.photo) {
    return (
      <img
        src={member.photo}
        alt=""
        className="h-14 w-14 shrink-0 rounded-2xl border border-pill-border object-cover"
      />
    );
  }
  return (
    <span
      className={`flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl ${TILE[member.id]}`}
    >
      <img src={CHARACTERS[member.character]} alt="" className="h-auto w-10" />
    </span>
  );
}

// "Quiénes somos": una tarjeta por integrante, con la fotito al lado del nombre, el rol y un
// párrafo corto sobre cada uno. Al pasar el cursor, la tarjeta sube y crece un poco.
export default function AboutBios() {
  const { t } = useI18n();
  return (
    <section aria-labelledby="about-bios" className="mx-auto max-w-330 px-5 py-8 sm:px-8 lg:py-12">
      <h2 id="about-bios" className="mb-8 text-center font-display text-mid font-black tm-scroll-in">
        {t("about.bios.title")}
      </h2>
      <ul className="grid gap-5 md:grid-cols-3 lg:gap-6">
        {TEAM.map((member) => (
          // La animación de entrada va en el <li>; el hover, en la tarjeta de adentro (así no se pisan).
          <li key={member.id} className="tm-scroll-in">
            <div className="flex h-full flex-col gap-4 rounded-card bg-raised p-6 shadow-card transition-[translate,scale,box-shadow] duration-400 ease-[cubic-bezier(.34,1.56,.64,1)] hover:-translate-y-1.5 hover:scale-[1.02] hover:shadow-[var(--tm-shadow-lift)] motion-reduce:hover:translate-y-0 motion-reduce:hover:scale-100 sm:p-7">
            <div className="flex items-center gap-3.5">
              <TeamPhoto member={member} />
              <div className="flex min-w-0 flex-col">
                <h3 className="font-display text-xl leading-tight font-extrabold tracking-tight">
                  {member.name}
                </h3>
                <p className="text-sm font-semibold text-text-muted">
                  {t(`about.team.${member.id}.role`)}
                </p>
              </div>
            </div>
            <p className="text-base leading-relaxed text-text-muted">
              {t(`about.team.${member.id}.bio`)}
            </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
