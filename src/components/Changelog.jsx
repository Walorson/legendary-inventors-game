import { useEffect } from "react";
import { MenuButton } from "./MenuControls";
import { CHANGES } from "../data/changelog";
import { VERSION } from "../version";
import { t } from "../i18n";
import "./Changelog.css";

// Lista zmian w tym wydaniu, na cały ekran jak opcje; Escape też wraca do menu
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
      <h1 className="menu-screen__heading">{t("Zmiany: Release {version}", { version: VERSION })}</h1>
      <section className="changelog__panel">
        {/* tabIndex: listę da się przewijać też klawiaturą */}
        <div className="changelog__list" tabIndex={0} role="region" aria-label={t("Lista zmian")}>
          {CHANGES.map(({ title, items }) => (
            <section key={title}>
              <h2 className="changelog__group">{title}</h2>
              <ul>
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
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
