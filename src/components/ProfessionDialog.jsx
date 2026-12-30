import { useEffect, useRef } from "react";
import { ProfessionEmblem } from "./ProfessionBadge";
import { professionOf } from "../data/professions";
import { fitWindow } from "./fitWindow";
import { t, tx } from "../i18n";
import "./ProfessionDialog.css";

// Certyfikat: jaką profesję ma gracz i co ona zmienia w zasadach
export default function ProfessionDialog({ player, onClose }) {
  const closeRef = useRef(null);
  const { id, name, rules } = professionOf(player.profession);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="profession-dialog"
      data-overlay
      ref={fitWindow}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="profession-dialog__window"
        data-profession={id}
        role="dialog"
        aria-modal="true"
        aria-labelledby="profession-dialog-title"
        style={{ "--player": player.color }}
      >
        <span className="profession-dialog__emblem">
          <ProfessionEmblem id={id} />
        </span>
        <p className="profession-dialog__kicker">{t("Certyfikat")}</p>
        <h2 className="profession-dialog__title" id="profession-dialog-title">
          {name}
        </h2>
        <p className="profession-dialog__owner">{tx("Dla: <strong>{name}</strong>", { name: player.name })}</p>
        <ul className="profession-dialog__rules">
          {rules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
        <button type="button" className="profession-dialog__close" ref={closeRef} onClick={onClose}>
          {t("Zamknij")}
        </button>
      </div>
    </div>
  );
}
