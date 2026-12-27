import { useEffect, useRef } from "react";
import ItemToken from "./ItemToken";
import { HELP_CHOICE, eraLabel } from "./gameLogic";
import { fitWindow } from "./fitWindow";
import { t } from "../i18n";
import "./GrowthDialog.css";
import "./HelpDialog.css";

// Zwykła gra: po erze ostatni gracz wybiera dwa różne żetony z listy. Wygląda jak GrowthDialog.
// picks: numery wybranych z listy items, onToggle(numer)
export default function HelpDialog({ player, era, items, picks, onToggle, onConfirm }) {
  const windowRef = useRef(null);
  useEffect(() => windowRef.current?.focus(), [player.id]);

  return (
    <div className="growth-dialog" data-overlay ref={fitWindow}>
      <div
        className="growth-dialog__window help-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-dialog-title"
        tabIndex={-1}
        ref={windowRef}
        style={{ "--player": player.color }}
      >
        <header className="growth-dialog__header">
          <p className="growth-dialog__kicker">
            <strong>{player.name}</strong> · {t("Koniec ery: {era}", { era: eraLabel(era) })}
          </p>
          <h2 className="growth-dialog__title" id="help-dialog-title">
            {t("Wybierz 2 żetony")}
          </h2>
          <p className="growth-dialog__hint">{t("To pomoc za ostatnie miejsce. Każdy żeton możesz wziąć raz.")}</p>
        </header>

        <div className="help-dialog__tokens">
          {items.map((item, index) => {
            const picked = picks.includes(index);
            return (
              <button
                type="button"
                className="help-dialog__token"
                aria-pressed={picked}
                disabled={!picked && picks.length >= HELP_CHOICE}
                onClick={() => onToggle(index)}
                key={item.type}
              >
                <ItemToken item={item} as="span" />
                {item.name}
              </button>
            );
          })}
        </div>

        <footer className="growth-dialog__footer help-dialog__footer">
          <button
            type="button"
            className="growth-dialog__confirm"
            disabled={picks.length < HELP_CHOICE}
            onClick={onConfirm}
          >
            {t("Weź żetony ({count}/{total})", { count: picks.length, total: HELP_CHOICE })}
          </button>
        </footer>
      </div>
    </div>
  );
}
