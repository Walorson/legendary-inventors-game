import { createRoot } from "react-dom/client";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { t } from "../i18n";

export function showExit() {
  if (document.querySelector(".desktop-exit")) return;
  const dialog = document.createElement("dialog");
  dialog.className = "desktop-exit";
  dialog.setAttribute("aria-labelledby", "exit-question");
  document.body.append(dialog);
  const root = createRoot(dialog);
  dialog.onclose = () => {
    root.unmount();
    dialog.remove();
  };
  root.render(
    <div ref={node => {
      if (!node) return;
      dialog.showModal();
      node.querySelector(".cancel").focus();
    }}>
      <h2 id="exit-question" style={{color: "#fefefe"}}>{t("Czy na pewno chcesz wyjść z gry?")}</h2>
      <div className="desktop-exit__actions">
        <button onClick={() => getCurrentWindow().destroy()}>{t("Tak")}</button>
        <button className="cancel" onClick={() => dialog.close()}>{t("Nie")}</button>
      </div>
    </div>
  );
}
