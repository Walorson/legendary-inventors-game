import { STATS } from "../data/stats";
import { quality } from "../images";
import ItemToken from "./ItemToken";
import { t, tx } from "../i18n";
import "./TurnNotice.css";

/* Pasek między osią er a stołem: kto ma turę i co właśnie robi bot albo kto budzi naukowców.
   Zawsze zajmuje to samo miejsce, więc stół się nie przesuwa. */

const Arrow = () => (
  <span className="turn-notice__arrow" aria-hidden="true">
    →
  </span>
);

// Dokładane klocki: ikona statystyki i liczba
function Blocks({ contribution }) {
  return contribution.map((count, i) =>
    count > 0 ? (
      <span className="turn-notice__chip" key={STATS[i].name}>
        <img src={quality(STATS[i].icon)} alt={STATS[i].name} />+{count}
      </span>
    ) : null
  );
}

// Ruch bota; dane zebrane w chwili zapowiedzi (noticeOf w Game.jsx)
function Move({ notice }) {
  const { type, inventor, title, contribution, statIndex, from, item } = notice;
  switch (type) {
    case "place":
      return (
        <>
          <b>{inventor}</b>
          <Arrow />
          <b>{title}</b>
          <Blocks contribution={contribution} />
        </>
      );
    case "bonus":
      return (
        <>
          {item && <ItemToken item={item} as="span" />}
          {t("dokłada klocki")}
          <Arrow />
          <b>{title}</b>
          <Blocks contribution={contribution} />
        </>
      );
    case "upgrade":
      return (
        <>
          {tx("ulepsza: <b>{name}</b>", { name: inventor })}
          <span className="turn-notice__chip turn-notice__chip--upgrade">
            <img src={quality(STATS[statIndex].icon)} alt="" />
            {STATS[statIndex].name} {from}
            <Arrow />
            {from + 1}
          </span>
        </>
      );
    case "flip":
      return (
        <>
          <ItemToken item={item} as="span" />
          {t("odwraca żeton na ulepszenie 1")}
        </>
      );
    case "coffee":
      return (
        <>
          <ItemToken item={item} as="span" />
          {t("parzy kawę: wszyscy naukowcy wstają")}
        </>
      );
    case "rest":
      return t("budzi naukowców");
    default:
      return t("kończy turę");
  }
}

// player: kto ma turę; notice: jego ruch albo null
// resting: { reason } gdy tura idzie na pobudkę; mine: gra człowiek przy tym ekranie
// hidden: rozdawanie kart, koniec ery
export default function TurnNotice({ player, notice, resting, mine, hotseat, hidden }) {
  if (hidden) return <div className="turn-notice turn-notice--hidden" />;

  const busy = Boolean(notice || resting);
  let content;
  if (resting) {
    content = (
      <>
        <span className="fx-rest__sky" aria-hidden="true">
          <span className="fx-rest__moon" />
          <span className="fx-rest__sun" />
        </span>
        <strong>{player.name}</strong> {t("budzi naukowców")}
        <span className="turn-notice__more">
          {resting.reason === "all" ? t("wszyscy spali, tura mija") : t("kosztem tury")}
        </span>
      </>
    );
  } else if (notice) {
    content = (
      <>
        <strong>{player.name}</strong> <Move notice={notice} />
      </>
    );
  } else if (mine) {
    content = hotseat ? (
      <>
        {tx("Tura: <strong>{name}</strong>", { name: player.name })}
      </>
    ) : (
      <strong>{t("Twoja tura")}</strong>
    );
  } else {
    content = (
      <>
        <strong>{player.name}</strong> {t("myśli…")}
      </>
    );
  }

  return (
    <div
      className={`turn-notice ${busy ? "turn-notice--busy" : ""}`}
      style={{ "--player": player.color }}
      role="status"
    >
      {/* key: nowy komunikat wskakuje od nowa */}
      <p className="turn-notice__text" key={notice?.key ?? (resting ? "rest" : `idle-${player.id}`)}>
        {content}
      </p>
    </div>
  );
}
