import { useEffect, useRef, useState } from "react";
import { sendChat } from "../net/connection";
import { t } from "../i18n";

const MESSAGE_LENGTH = 200; // tyle samo co w server/rooms.js

// Rozmowa w pokoju. messages: [{ id, playerId, name, number, text, mine }]
export default function RoomChat({ messages }) {
  const [text, setText] = useState("");
  const listRef = useRef(null);
  useEffect(() => {
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages.length]);

  const submit = (event) => {
    event.preventDefault();
    if (!text.trim()) return;
    sendChat(text);
    setText("");
  };

  return (
    <section className="chat" aria-label={t("Czat")}>
      <h3 className="main-menu__setting-label">{t("Czat")}</h3>
      <div className="chat__list" ref={listRef} role="log" tabIndex={0}>
        {messages.length === 0 && <p className="chat__empty">{t("Napisz coś do pozostałych graczy")}</p>}
        {messages.map(({ id, playerId, name, number, text: message, mine }, i) => (
          <p
            className={[
              "chat__message",
              mine && "chat__message--mine",
              // inny autor niż w poprzedniej: większy odstęp
              i > 0 && messages[i - 1].playerId !== playerId && "chat__message--next",
            ]
              .filter(Boolean)
              .join(" ")}
            key={id}
          >
            <strong>{name || `${t("Gracz")} ${number}`}:</strong> {message}
          </p>
        ))}
      </div>
      <form className="chat__form" onSubmit={submit}>
        <input
          aria-label={t("Wiadomość")}
          placeholder={t("Wiadomość")}
          autoComplete="off"
          maxLength={MESSAGE_LENGTH}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <button type="submit" disabled={!text.trim()}>
          {t("Wyślij")}
        </button>
      </form>
    </section>
  );
}
