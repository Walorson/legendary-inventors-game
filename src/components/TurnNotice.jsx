import { STATS } from "../data/stats";
import { quality } from "../images";
import ItemToken from "./ItemToken";
import { BlindChips } from "./BlindBlocks";
import { t, tx } from "../i18n";
import "./TurnNotice.css";

/* Pasek między osią er a stołem: kto ma turę i co właśnie robi bot albo kto budzi naukowców.
   Zawsze zajmuje to samo miejsce, więc stół się nie przesuwa. */

const Arrow = () => (
  <span className="turn-notice__arrow" aria-hidden="true">
    →
  </span>
);

// Dokładane klocki: ikona statystyki i liczba (w trybie Eureka dopiero po włożeniu, patrz "blind")
function Blocks({ contribution }) {
  if (!contribution) return null;
  return contribution.map((count, i) =>
    count > 0 ? (
      <span className="turn-notice__chip" key={STATS[i].name}>
        <img src={quality(STATS[i].icon)} alt={STATS[i].name} />+{count}
      </span>
    ) : null
  );
}

// Ruch bota; dane zebrane w chwili zapowiedzi (moveNotice.js)
function Move({ notice }) {
  const { type, inventor, title, contribution, statIndex, from, item } = notice;
  switch (type) {
    case "place":
      // Szemrany: nie widać, który to naukowiec
      return (
        <>
          {inventor ? <b>{inventor}</b> : t("dokłada klocki")}
          <Arrow />
          <b>{title}</b>
          <Blocks contribution={contribution} />
          {notice.slipped > 0 && (
            <span className="turn-notice__more">{t("Wypadły klocki: {count}", { count: notice.slipped })}</span>
          )}
        </>
      );
    // Eureka: co z włożonych klocków weszło, a co nie
    case "blind":
      return (
        <>
          <Arrow />
          <b>{title}</b>
          <BlindChips entries={notice.entries} chip="turn-notice__chip" />
        </>
      );
    // na kogo czekają pozostali (u obserwującego)
    case "wait":
      return t("Czekamy na: {names}", { names: notice.names.join(", ") });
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
          {notice.reached && (
            <b className="turn-notice__reached">{notice.reached === "nirvana" ? t("Nirwana!") : t("Oświecenie!")}</b>
          )}
        </>
      );
    case "flip":
      return (
        <>
          <ItemToken item={item} as="span" />
          {t("odwraca żeton na ulepszenie 1")}
        </>
      );
    case "forge":
      return (
        <>
          {t("wykuwa w kuźni")}
          <ItemToken item={item} as="span" />
          +
          <ItemToken item={notice.other} as="span" />
          <Arrow />
          <ItemToken item={notice.forged} as="span" />
        </>
      );
    // kasyno: najpierw sam zakład, a po zakręceniu wynik
    case "spin":
      return (
        <>
          {t("stawia w kasynie:")} <b>{title}</b>
          {notice.outcome && <Arrow />}
          {notice.outcome === "double" && <b>×2</b>}
          {notice.outcome === "token" && <ItemToken item={item} as="span" />}
          {notice.outcome === "lose" && t("patent trafia na rynek")}
        </>
      );
    case "buy":
      return (
        <>
          {t("wykupuje patent")}
          {notice.items.map((token) => (
            <ItemToken item={token} as="span" key={token.id} />
          ))}
          <Arrow />
          <b>{title}</b>
        </>
      );
    case "gift":
      return (
        <>
          {t("wysyła gołębiem")}
          {item ? <ItemToken item={item} as="span" /> : <b>{title}</b>}
          <Arrow />
          <b>{notice.to}</b>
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

// Pomoc po erze: kto i jakie żetony dostaje (bez żetonów: dopiero wybiera). notice: { group, gifts: [{ name, color, items }] }
function Help({ notice }) {
  return (
    <>
      {notice.group === null
        ? t("Pomoc za ostatnie miejsce:")
        : t("Pomoc dla przegrywającej drużyny:")}
      {notice.gifts.map(({ name, color, items }) => (
        <span className="turn-notice__help" style={{ "--player": color }} key={name}>
          <strong>{name}</strong>
          {items.length === 0 && t("wybiera 2 żetony…")}
          {items.map((item) => (
            <ItemToken item={item} as="span" key={item.id} />
          ))}
        </span>
      ))}
    </>
  );
}

// player: kto ma turę; notice: jego ruch albo null
// resting: { reason } gdy tura idzie na pobudkę; mine: gra człowiek przy tym ekranie
// picker: kto teraz wybiera nagrodę (ważniejsze niż to, czyja jest tura)
// hidden: rozdawanie kart, koniec ery
export default function TurnNotice({ player, notice, resting, mine, hotseat, picker, hidden }) {
  if (picker) {
    return (
      <div className="turn-notice" style={{ "--player": picker.color }} role="status">
        <p className="turn-notice__text" key={`pick-${picker.id}`}>
          <span>{tx("Wybiera: <strong>{name}</strong>", { name: picker.name })}</span>
        </p>
      </div>
    );
  }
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
  } else if (notice?.type === "help") {
    content = <Help notice={notice} />;
  } else if (notice?.type === "wait") {
    content = <Move notice={notice} />;
  } else if (notice) {
    content = (
      <>
        <strong>{player.name}</strong> <Move notice={notice} />
      </>
    );
  } else if (mine) {
    content = hotseat ? (
      <>
        <span>{tx("Tura: <strong>{name}</strong>", { name: player.name })}</span>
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
