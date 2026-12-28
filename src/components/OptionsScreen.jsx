import { useEffect, useRef } from "react";
import { DEFAULT_SETTINGS, FONT_SIZES, GRAPHICS, setSetting, useSettings } from "../settings";
import { SOUNDS, playEffect } from "../sounds";
import { Choice, MenuButton } from "./MenuControls";
import { changeDisplay, defaults, desktop, useDisplay } from "../../desktop/display";
import SettingsPreview from "./SettingsPreview";
import { LANGUAGES, t } from "../i18n";
import { NICKNAME_LENGTH, randomNickname } from "../nickname";

/* Opcje w menu głównym (style w MainMenu.css). Każda zmiana działa i zapisuje się od razu. */

function Switch({ checked, onChange, children }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className="main-menu__switch"
      onClick={onChange}
    >
      {children}
    </button>
  );
}

// Suwak głośności 0–100%; onCommit: po puszczeniu suwaka (myszką albo klawiszem)
function VolumeSlider({ label, value, onChange, onCommit }) {
  return (
    <label className="main-menu__slider">
      <span className="main-menu__setting-label">
        {label} <output>{value === 0 ? t("wyciszone") : `${value}%`}</output>
      </span>
      <input
        type="range"
        min="0"
        max="100"
        step="5"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
      />
    </label>
  );
}

// Pseudonim widać w grze zamiast „Gracz 1”; puste pole = bez pseudonimu
function Nickname({ value }) {
  return (
    <div className="main-menu__nickname">
      <label className="main-menu__setting-label" htmlFor="nickname">
        {t("Pseudonim")}
      </label>
      <div className="main-menu__nickname-row">
        <input
          id="nickname"
          type="text"
          autoComplete="off"
          spellCheck={false}
          maxLength={NICKNAME_LENGTH}
          placeholder={`${t("Gracz")} 1`}
          value={value}
          onChange={(event) => setSetting("nickname", event.target.value)}
        />
        <button type="button" onClick={() => setSetting("nickname", randomNickname(value))}>
          {t("Losuj")}
        </button>
      </div>
    </div>
  );
}

// glitch: zakłócenia obrazu, jedyne ustawienie trzymane w MainMenu
export default function OptionsScreen({ glitch, defaultGlitch, onGlitchChange, onBack }) {
  const settings = useSettings();
  const display = useDisplay();
  const isDefault =
    (!desktop || (!display.fullscreen && display.resolution === defaults.resolution)) &&
    glitch === defaultGlitch &&
    Object.entries(DEFAULT_SETTINGS).every(([key, value]) => settings[key] === value);

  const restoreDefaults = () => {
    Object.entries(DEFAULT_SETTINGS).forEach(([key, value]) => setSetting(key, value));
    onGlitchChange(defaultGlitch);
    if (desktop) changeDisplay(defaults);
  };

  // klawiatura zaczyna od góry listy, więc opcje nie otwierają się przewinięte na dół
  const optionsRef = useRef(null);
  useEffect(() => {
    optionsRef.current.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onBack]);

  return (
    <main className="main-menu__settings menu-screen">
      <h1 className="menu-screen__heading">{t("Opcje")}</h1>
      <section className="main-menu__settings-panel" aria-label={t("Ustawienia")}>
        <div className="main-menu__options" ref={optionsRef} tabIndex={-1}>
          <div className="main-menu__languages">
            <Choice
              label={t("Język")}
              options={LANGUAGES}
              value={settings.language}
              onChange={(value) => setSetting("language", value)}
            />
          </div>
          <Nickname value={settings.nickname} />
          {desktop && <>
            <Switch checked={display.fullscreen} onChange={() => changeDisplay({ fullscreen: !display.fullscreen })}>
              {t("Pełny ekran")} (F11)
            </Switch>
            <label className="desktop-size">
              <span className="main-menu__setting-label">{t("Rozdzielczość okna")}</span>
              <select
                disabled={display.fullscreen}
                value={display.resolution}
                onChange={event => changeDisplay({ resolution: event.target.value })}
              >
                <option value="max">{t("Zmaksymalizowane")}</option>
                {display.sizes.map(size => (
                  <option key={size} value={size}>{size.replace("x", " × ")}</option>
                ))}
              </select>
            </label>
          </>}
          <VolumeSlider
            label={t("Muzyka")}
            value={settings.volume}
            onChange={(value) => setSetting("volume", value)}
          />
          <VolumeSlider
            label={t("Efekty")}
            value={settings.effectsVolume}
            onChange={(value) => setSetting("effectsVolume", value)}
            // po puszczeniu suwaka słychać próbkę efektu w nowej głośności
            onCommit={() => playEffect(SOUNDS.itemGet, { maxDuration: 1200, fade: 500 })}
          />
          <Choice
            label={t("Grafika")}
            options={GRAPHICS}
            value={settings.graphics}
            onChange={(value) => setSetting("graphics", value)}
          />
          <Choice
            label={t("Rozmiar czcionki")}
            options={FONT_SIZES}
            value={settings.fontSize}
            onChange={(value) => setSetting("fontSize", value)}
          />
          <Switch checked={glitch} onChange={() => onGlitchChange(!glitch)}>
            {t("Zakłócenia i straszny obraz")}
          </Switch>
        </div>
        <div className="main-menu__settings-actions">
          <MenuButton disabled={isDefault} onClick={restoreDefaults}>
            {t("Przywróć domyślne")}
          </MenuButton>
          <MenuButton onClick={onBack}>
            {t("Wróć")}
          </MenuButton>
        </div>
      </section>
      <SettingsPreview />
    </main>
  );
}
