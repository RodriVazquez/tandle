import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import Avatar from "../../components/Avatar.jsx";
import { avatarNameKey } from "../../components/characters.js";
import IntroAudioPlayer from "../../components/IntroAudioPlayer.jsx";
import { useI18n } from "../../i18n/index.jsx";
import PhotoMenu from "./PhotoMenu.jsx";
import ProfileInterests from "./ProfileInterests.jsx";

// Escritorio: cuántas líneas de "Sobre mí" entran enteras sin quitarle a los intereses su fila. Si
// la bio es más larga, se corta en la última línea entera con "…" (el recuadro siempre se ve
// completo, sin barrita). null = sin límite.
function useBioLines(fit) {
  const area = useRef(null);
  const bio = useRef(null);
  const [lines, setLines] = useState(null);
  useLayoutEffect(() => {
    if (!fit || !area.current || !bio.current) {
      setLines(null);
      return undefined;
    }
    const measure = () => {
      const box = area.current;
      const text = bio.current;
      const style = getComputedStyle(box);
      const gap = Number.parseFloat(style.rowGap) || 0;
      // Lo mínimo de los intereses: su título más una fila de chips.
      const interests = box.querySelector("[data-interests]");
      const chips = interests.lastElementChild;
      const row = box.querySelector("[data-plus]")?.offsetHeight ?? 0;
      const interestsMin = interests.offsetHeight - chips.offsetHeight + row;
      // Todo lo del bloque "Sobre mí" que no es el texto (título, relleno del recuadro, audio).
      const bioBlock = text.closest("[data-bio]");
      const aroundText = bioBlock.offsetHeight - text.offsetHeight;
      const lineHeight = Number.parseFloat(getComputedStyle(text).lineHeight);
      const available =
        box.clientHeight - Number.parseFloat(style.paddingTop) - gap - interestsMin - aroundText;
      setLines(Math.max(1, Math.floor((available + 1) / lineHeight)));
    };
    measure();
    // Se vuelve a medir si cambia el alto disponible o el de algún bloque, y cuando termina de
    // cargar la tipografía (cambia cuánto ocupa cada línea).
    const observer = new ResizeObserver(measure);
    observer.observe(area.current);
    for (const block of area.current.querySelectorAll("[data-bio], [data-interests] > h3")) {
      observer.observe(block);
    }
    let alive = true;
    document.fonts?.ready.then(() => alive && measure());
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [fit]);
  return { area, bio, lines };
}

// `action`: algo chico a la derecha del título (el audio de presentación).
function Block({ title, action, children }) {
  return (
    <div data-bio className="flex shrink-0 flex-col gap-2.5 short:gap-1.5">
      <div className="flex min-h-5 items-center justify-between gap-3">
        <h3 className="text-xs font-extrabold tracking-wide text-text-muted uppercase">{title}</h3>
        {action}
      </div>
      {children}
    </div>
  );
}

// Tarjeta de la persona en escritorio: avatar, nombre, mail e idiomas arriba; sobre mí (completo);
// nivel e intereses; y los botones de test de nivel y editar, chicos y lado a lado. Si el
// contenido no entra, baja dentro de la tarjeta y los botones quedan siempre a la vista.
export default function ProfileCard({ user, catalog, onEdit, fit = false }) {
  const { t, lang } = useI18n();
  const { area, bio, lines } = useBioLines(fit);
  const nameOf = (item) => (lang === "en" ? item?.nameEn : item?.nameEs);
  const language = (code) => catalog.languages.find((item) => item.code === code);
  const interests = catalog.interests.filter((i) => user.interestIds.includes(i.id));
  return (
    <section className="flex h-full animate-page-in flex-col gap-4 rounded-card border border-border bg-raised p-5 shadow-soft max-[1439px]:gap-3 short:gap-3 short:p-4 xl:p-6 xl:short:p-4 [@media(max-height:820px)]:gap-3 xl:[@media(max-height:820px)]:p-5">
      <div className="flex items-center gap-4">
        <div className="relative shrink-0">
          <Avatar
            preset={user.avatarPreset}
            hasPhoto={user.hasPhoto}
            userId={user.id}
            label={t(avatarNameKey(user.avatarPreset))}
            size="xlFit"
            frame="tile"
          />
          <PhotoMenu hasPhoto={user.hasPhoto} />
        </div>
        <div className="flex min-w-0 flex-col items-start gap-0.5">
          <p className="tm-section break-words">{user.displayName}</p>
          <p className="text-sm font-semibold break-all text-text-muted short:text-xs">
            {user.email}
          </p>
          <dl className="m-0 mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-sm max-[1439px]:text-xs short:mt-1">
            <div className="flex gap-1">
              <dt className="text-text-muted">{t("profile.native")}:</dt>
              <dd className="m-0 font-bold">{nameOf(language(user.nativeLanguage))}</dd>
            </div>
            <div className="flex gap-1">
              <dt className="text-text-muted">{t("profile.learning")}:</dt>
              <dd className="m-0 font-bold">{nameOf(language(user.learningLanguage))}</dd>
            </div>
          </dl>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        <div aria-hidden="true" className="border-t border-border" />
        {/* "Sobre mí" se ve siempre entero (o cortado en una línea entera con "…") y los intereses
            guardan al menos una fila completa. */}
        <div
          ref={area}
          className="flex min-h-0 flex-1 flex-col gap-4 pt-3 short:gap-2.5 short:pt-2 [@media(max-height:820px)]:gap-3.5"
        >
          <div>
            <Block
              title={t("profile.about")}
              action={
                user.introAudioMs && (
                  <IntroAudioPlayer
                    compact
                    userId={user.id}
                    durationMs={user.introAudioMs}
                    name={user.displayName}
                  />
                )
              }
            >
              <p
                title={lines && user.bio ? user.bio : undefined}
                className={`rounded-tile bg-surface px-3.5 py-2.5 text-ink short:py-2 [@media(max-height:820px)]:py-2 dark:bg-cream ${
                  user.bio ? "leading-snug max-[1439px]:text-sm" : "text-sm text-ink/70"
                }`}
              >
                {/* El corte va en el texto, no en el recuadro: así lo oculto no asoma en el relleno. */}
                <span
                  ref={bio}
                  style={lines ? { WebkitLineClamp: lines } : undefined}
                  className={
                    lines
                      ? "overflow-hidden [display:-webkit-box] [-webkit-box-orient:vertical]"
                      : "block"
                  }
                >
                  {user.bio || t("profile.aboutEmpty")}
                </span>
              </p>
            </Block>
          </div>
          <div
            data-interests
            className={`flex flex-col gap-1.5 short:gap-1 ${fit ? "flex-1 basis-0" : ""}`}
          >
            <h3 className="text-xs font-extrabold tracking-wide text-text-muted uppercase">
              {t("profile.interests")}
            </h3>
            <ProfileInterests
              fit={fit}
              label={t("profile.interests")}
              items={[
                ...(user.level
                  ? [
                      {
                        key: "level",
                        label: `${t("profile.level")} ${t(`level.${user.level}`)}`,
                        strong: true,
                      },
                    ]
                  : []),
                ...interests.map((interest) => ({ key: interest.id, label: nameOf(interest) })),
              ]}
            />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onEdit}
          className="tm-btn min-h-10 border-2 border-outline px-1.5 text-xs whitespace-nowrap hover:bg-surface min-[1400px]:text-sm"
        >
          {t("profile.edit")}
        </button>
        <Link
          to="/nivel"
          className="tm-btn min-h-10 border-2 border-primary-strong bg-primary-strong px-1.5 text-xs whitespace-nowrap text-on-primary min-[1400px]:text-sm"
        >
          {t("profile.retakePlacement")}
        </Link>
      </div>
    </section>
  );
}
