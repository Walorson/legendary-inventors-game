import { SOUNDS, playEffect } from "../sounds";

/* Przyciski i wybory wspólne dla menu głównego i panelu tworzenia gry (style w MainMenu.css) */

export function MenuButton({ primary = false, children, ...props }) {
  return (
    <button
      type="button"
      className={`main-menu__button ${primary ? "main-menu__button--primary" : ""}`}
      // dźwięk przy najechaniu myszką
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse" && !props.disabled) playEffect(SOUNDS.menuHover);
      }}
      {...props}
    >
      {children}
    </button>
  );
}

// Wybór jednej z kilku opcji (np. rozmiar czcionki): rząd przycisków jak przełącznik
export function Choice({ label, options, value, onChange }) {
  return (
    <fieldset className="main-menu__choice">
      <legend className="main-menu__setting-label">{label}</legend>
      <div className="main-menu__choice-options">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
