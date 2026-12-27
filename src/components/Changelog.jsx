import { useEffect } from "react";
import { MenuButton } from "./MenuControls";
import { RELEASES } from "../data/changelog";
import { t } from "../i18n";
import "./Changelog.css";

// Lista zmian w wydaniach, na cały ekran jak opcje; Escape też wraca do menu
export default function Changelog({ onBack }) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onBack]);

  return (
    <main className="changelog menu-screen">
      <h1 className="menu-screen__heading">{t("Lista zmian")}</h1>
      <section className="changelog__panel">
        {/* tabIndex: listę da się przewijać też klawiaturą */}
        <div className="changelog__list" tabIndex={0} role="region" aria-label={t("Lista zmian")}>
          {RELEASES.map(({ version, groups }) => (
            <section className="changelog__release" key={version}>
              <h2 className="changelog__version">Release {version}</h2>
              {groups.map(({ title, items }) => (
                <section key={title ?? version}>
                  {title && <h3 className="changelog__group">{title}</h3>}
                  <ul>
                    {items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </section>
          ))}
        </div>
        <MenuButton autoFocus onClick={onBack}>
          {t("Wróć")}
        </MenuButton>
      </section>
    </main>
  );
}
