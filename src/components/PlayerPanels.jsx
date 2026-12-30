import { memo, useCallback, useState } from "react";
import ChainHint from "./ChainHint";
import InventorTile from "./InventorTile";
import ItemMenu from "./ItemMenu";
import ItemToken from "./ItemToken";
import LeonardoBadge from "./LeonardoBadge";
import MailBird from "./MailBird";
import PatentCard from "./PatentCard";
import ProfessionBadge from "./ProfessionBadge";
import { itemFor } from "./items";
import { BoardedInventors, BoardedStash } from "./Planks";
import { CasinoButton } from "./CasinoDialog";
import { EmoteButton } from "./Emotes";
import { ForgeButton } from "./ForgeDialog";
import {
  GIFTS_PER_ERA, STAT_KEYS, getChainFill, getPoints, inventionTitle, needsWaking, teamLabel,
} from "./gameLogic";
import { t, textWidth, tn } from "../i18n";

/* Panele graczy: mój po prawej (MyPanel) i karty pozostałych po lewej (Opponents) */

// Pula punktów zwycięstwa obok nazwy gracza; kliknięcie pokazuje, za co są punkty
// (bez onOpen sama liczba)
function PointsPool({ player, onOpen }) {
  const { total } = getPoints(player);
  const label = t("Punkty zwycięstwa: {total}", { total });
  const content = (
    <>
      <span className="game-points__icon" aria-hidden="true" />
      {/* key: po zdobyciu punktów liczba podskakuje */}
      <span className="game-points__total" key={total}>
        {total}
      </span>
    </>
  );
  if (!onOpen) {
    return (
      <span className="game-points game-points--closed" data-points-pool={player.id} title={label}>
        {content}
      </span>
    );
  }
  return (
    <button
      type="button"
      className="game-points"
      data-points-pool={player.id}
      aria-label={`${label}. ${t("Pokaż, za co")}`}
      title={t("Punkty zwycięstwa: pokaż, za co")}
      onClick={() => onOpen(player.id)}
    >
      {content}
    </button>
  );
}

// leonardo: gracz ma znacznik Leonarda da Vinci (aniołek lata obok nazwy)
// teamScore: punkty jego drużyny (null: gra bez drużyn); mailLeft: ile żetonów mogę mu jeszcze
// wysłać gołębiem w tej erze (null: nie jest z mojej drużyny)
function PlayerHeader({ player, teamScore, mailLeft = null, leonardo = false, onOpenPoints }) {
  // długi pseudonim jest w dwóch wierszach, a dwa słowa dzielą się wcześniej niż jedno
  const isLong = textWidth(player.name) > (player.name.includes(" ") ? 8 : 11);
  const name = (
    <span
      className={`game-player__name ${isLong ? "game-player__name--long" : ""}`}
      title={player.name}
    >
      {player.name}
    </span>
  );
  return (
    <header className="game-player__header" style={{ "--player": player.color }}>
      <span className="game-player__dot" aria-hidden="true" />
      {teamScore !== null ? (
        <span className="game-player__who">
          {name}
          <span
            className="game-player__team"
            title={`${teamLabel(player.group)}. ${t("Punkty całej drużyny: {total}", { total: teamScore })}`}
          >
            {teamLabel(player.group)}
            <span className="game-player__team-points">
              <span className="game-points__icon" aria-hidden="true" />
              {teamScore}
            </span>
          </span>
        </span>
      ) : (
        name
      )}
      <PointsPool player={player} onOpen={onOpenPoints} />
      {mailLeft !== null && (
        <span
          className="game-player__mail"
          title={[
            t("Poczta gołębia: przeciągnij na ten panel żeton albo patent, a trafi do: {name}", { name: player.name }),
            t("Żetony do wysłania w tej erze: {count} z {total}", { count: mailLeft, total: GIFTS_PER_ERA }),
          ].join(". ")}
        >
          <span className="game-player__mail-bird" data-mail-bird={player.id}>
            <MailBird label={t("Poczta gołębia")} />
          </span>
          <span className={`game-player__mail-left ${mailLeft === 0 ? "game-player__mail-left--none" : ""}`}>
            {mailLeft}
          </span>
        </span>
      )}
      {leonardo && (
        <span className="game-player__leonardo">
          <LeonardoBadge size={40} />
        </span>
      )}
    </header>
  );
}

// Co pokazać na płytce, gdy nad wynalazcami jest przeciągany żeton
function dropFor(hover, inventor) {
  if (!hover) return undefined;
  // kawa działa na wszystkich: każda płytka wie, że kawa jest blisko
  if (hover.kind === "coffee") {
    return { kind: "coffee", hovered: hover.inventorId === inventor.id, ready: hover.ready };
  }
  return hover.inventorId === inventor.id ? hover : undefined;
}

// droppable: można tu upuszczać żetony; dropHover: nad którym wynalazcą jest żeton
// waking: id wynalazców, którzy właśnie się budzą
// upgrade: bot ulepsza { inventorId, statIndex, done }; pozostali szarzeją
function Inventors({
  player,
  droppable = false,
  dropHover,
  waking = [],
  onOpen,
  leonardo = false,
  upgrade,
}) {
  const slotClass = (inventor) => {
    if (!upgrade) return "";
    if (upgrade.inventorId !== inventor.id) return "game-inventors__slot--dimmed";
    return `game-inventors__slot--upgrading ${upgrade.done ? "game-inventors__slot--upgraded" : ""}`;
  };

  return (
    <div className="game-inventors" data-drop-inventors={droppable ? "" : undefined}>
      {player.inventors.map((inventor) => (
        <div
          className={`game-inventors__slot ${slotClass(inventor)}`}
          key={inventor.id}
          data-upgrade={upgrade ? STAT_KEYS[upgrade.statIndex] : undefined}
        >
          <InventorTile
            inventor={inventor}
            droppable={droppable}
            drop={dropFor(dropHover, inventor)}
            waking={waking.includes(inventor.id)}
            onOpen={() => onOpen(inventor.id)}
          />
        </div>
      ))}
      {leonardo && (
        <span className="game-inventors__leonardo">
          <LeonardoBadge size={40} />
        </span>
      )}
    </div>
  );
}

// fresh: id dopiero co zdobytych (podświetlone), arriving: id, które jeszcze lecą
function Equipment({
  player,
  onItemClick,
  openItemId,
  canDrag,
  onItemDragStart,
  draggingId,
  fresh = [],
  arriving = [],
  onSeen,
}) {
  // Najechany łańcuch: { id, element }; dymek pokazuje, co uzupełnia
  const [hint, setHint] = useState(null);
  const items = player.equipment.map((item) => itemFor(player, item));
  if (items.length === 0) {
    return <p className="game-equipment__empty">{t("Brak przedmiotów")}</p>;
  }

  const isChain = (item) => item.type === "chain" && !item.flipped;
  // otwarte okienko żetonu mówi to samo, więc dymek znika
  const hinted = items.find(
    (item) => item.id === hint?.id && isChain(item) && item.id !== openItemId
  );

  return (
    <>
      <ul className="game-equipment" aria-label={t("Przedmioty")}>
        {items.map((item) => (
          <ItemToken
            item={item}
            key={item.id}
            isOpen={item.id === openItemId}
            onClick={onItemClick && ((element) => onItemClick(item, element))}
            onDragStart={
              onItemDragStart && canDrag?.(item)
                ? (event) => onItemDragStart(item, event)
                : undefined
            }
            isDragging={item.id === draggingId}
            isFresh={fresh.includes(item.id)}
            isArriving={arriving.includes(item.id)}
            onSeen={() => onSeen?.(item.id)}
            onHover={
              isChain(item)
                ? (element) => setHint(element && { id: item.id, element })
                : undefined
            }
          />
        ))}
      </ul>
      {hinted && <ChainHint element={hint.element} fill={getChainFill(player, hinted.id)} />}
    </>
  );
}

// Patent w ręce: do przeciągania (useItemDrag) ma id i rodzaj, jak żeton
const patentItem = (invention) => ({ id: invention.id, kind: "patent", invention });

const StillPatent = memo(PatentCard); // w grze patent się nie zmienia, więc rysuje się raz

// Zebrane patenty; kliknięcie otwiera podgląd, a w trybie drużynowym można je też wysyłać
function PatentCollection({
  inventions,
  onOpen,
  canDrag,
  onItemDragStart,
  draggingId,
  fresh = [],
  arriving = [],
  onSeen,
}) {
  const canSend = (invention) => Boolean(onItemDragStart && canDrag?.(patentItem(invention)));
  if (inventions.length === 0) {
    return <p className="game-equipment__empty">{t("Brak patentów")}</p>;
  }

  return (
    <ul className="game-collection" aria-label={t("Patenty")}>
      {inventions.map((invention) => (
        <li key={invention.id}>
          <button
            type="button"
            className={[
              "game-collection__card",
              fresh.includes(invention.id) && "game-collection__card--fresh",
              arriving.includes(invention.id) && "game-collection__card--arriving",
              canSend(invention) && "game-collection__card--draggable",
              draggingId === invention.id && "game-token--dragging",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-label={t("Pokaż patent: {title}", { title: inventionTitle(invention) })}
            onClick={() => onOpen(invention)}
            onPointerDown={
              canSend(invention)
                ? (event) => onItemDragStart(patentItem(invention), event)
                : undefined
            }
            onPointerEnter={fresh.includes(invention.id) ? () => onSeen?.(invention.id) : undefined}
          >
            <StillPatent invention={invention} />
          </button>
        </li>
      ))}
    </ul>
  );
}

// Przełącznik Przedmioty / Patenty: w moim panelu i u pozostałych graczy
// loot: { fresh, arriving, onSeen } – świeżo zdobyte nagrody (tylko mój panel);
// zakładki są wtedy celem lotu nagród (data-loot-target)
function EquipmentTabs({
  player,
  compact = false,
  onOpenPatent,
  onItemClick,
  openItemId,
  drag = {},
  loot,
  showItems = 0,
}) {
  const [tab, setTab] = useState("items"); // "items" | "patents"
  // showItems rośnie, gdy do przedmiotów coś trafia: zakładka sama się na nie przełącza
  const [shownItems, setShownItems] = useState(showItems);
  if (shownItems !== showItems) {
    setShownItems(showItems);
    setTab("items");
  }
  const fresh = loot?.fresh ?? [];

  const tabs = [
    { id: "items", label: t("Przedmioty"), list: player.equipment },
    { id: "patents", label: t("Patenty"), list: player.inventions },
  ];

  return (
    <div className={`game-stash ${compact ? "game-stash--compact" : ""}`}>
      <div className="game-tabs" role="group" aria-label={t("Ekwipunek: {name}", { name: player.name })}>
        {tabs.map(({ id, label, list }) => {
          // w zakładce są nowe rzeczy: świeci, dopóki się ich nie obejrzy
          const freshCount = list.filter((entry) => fresh.includes(entry.id)).length;
          return (
            <button
              type="button"
              key={id}
              className={`game-tabs__tab ${freshCount > 0 ? "game-tabs__tab--fresh" : ""}`}
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
              data-loot-target={loot ? `me-${id}` : undefined}
            >
              {label}
              <span className="game-tabs__count">{list.length}</span>
              {freshCount > 0 && (
                <span className="game-tabs__new" aria-label={t("nowe: {count}", { count: freshCount })}>
                  +{freshCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {tab === "items" ? (
        <Equipment
          player={player}
          onItemClick={onItemClick}
          openItemId={openItemId}
          {...drag}
          {...loot}
        />
      ) : (
        <PatentCollection inventions={player.inventions} onOpen={onOpenPatent} {...drag} {...loot} />
      )}
    </div>
  );
}

// Duży panel po prawej: człowiek, który ma turę (a w turze bota ten, kto grał ostatni)
// drag: { canDrag, onItemDragStart, draggingId, hover } do przeciągania żetonów na wynalazców
// loot: świeżo zdobyte nagrody; onWake: przycisk pobudki (null, gdy nie teraz)
// onPass: oddanie tury, tylko gdy nikt nie śpi i nikt nie może nic dołożyć (inaczej null)
// onEnd: Udziałowiec użył już kogoś w tej turze i sam ją kończy (inaczej null)
// onOpenProfession(id gracza): certyfikat z zasadami jego profesji
// onEmote: otwiera koło emotek; emoteWait: ms przerwy po ostatniej emotce (0: można)
// slideIn: panel właśnie zmienił gracza, więc wsuwa się z boku
// onForge, onCasino: otwiera kuźnię, kasyno (undefined: gra jest bez nich); lots: ile patentów jest na rynku; showItems: patrz EquipmentTabs
// readOnly: ogląda go obserwujący, więc nic się tu nie da zrobić; covered: patrz OpponentCard
export function MyPanel({
  player,
  teamScore,
  readOnly = false,
  covered = false,
  leonardo,
  isActive,
  isPicking,
  onOpenPatent,
  onOpenInventor,
  onOpenPoints,
  onOpenProfession,
  onFlipItem,
  drag,
  waking,
  loot,
  onWake,
  onPass,
  onEnd,
  onEmote,
  emoteWait,
  slideIn,
  onForge,
  canForge,
  onCasino,
  canGamble,
  lots,
  showItems,
}) {
  // liczy się tylko chwila pojawienia się panelu
  const [slides] = useState(slideIn);
  // Żeton z otwartym okienkiem: { id, element, rect }
  const [menu, setMenu] = useState(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  const menuItem = menu && player.equipment.find((item) => item.id === menu.id);

  const toggleMenu = (item, element) =>
    setMenu((current) =>
      current?.id === item.id
        ? null
        : { id: item.id, element, rect: element.getBoundingClientRect() }
    );

  return (
    <section
      className={[
        "game-panel",
        "game-me",
        isActive && "game-player--active",
        isPicking && "game-player--picking",
        slides && "game-me--slide",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ "--player": player.color }}
    >
      <PlayerHeader
        player={player}
        teamScore={teamScore}
        leonardo={leonardo}
        onOpenPoints={covered ? undefined : onOpenPoints}
      />
      {covered ? (
        <BoardedInventors name={player.name} />
      ) : (
        <Inventors
          player={player}
          droppable={!readOnly}
          dropHover={drag?.hover}
          waking={waking}
          onOpen={onOpenInventor}
        />
      )}
      {/* stałe miejsce: przycisk pojawia się i znika, a portrety zostają tam, gdzie były */}
      <div className={`game-me__action ${player.profession ? "game-me__action--profession" : ""}`}>
        {player.profession && <ProfessionBadge player={player} onOpen={onOpenProfession} />}
        {!readOnly && !onEnd && !covered && <WakeButton player={player} onWake={onWake} />}
        {onEnd && (
          <button type="button" className="game-wake" onClick={onEnd}>
            {t("Zakończ turę")}
          </button>
        )}
        {onPass && (
          <button type="button" className="game-wake" onClick={onPass}>
            {t("Brak ruchu, oddaj turę")}
          </button>
        )}
      </div>
      <div className="game-me__equipment">
        {covered ? (
          <BoardedStash name={player.name} rows={5} />
        ) : (
          <EquipmentTabs
            player={player}
            loot={loot}
            showItems={showItems}
            onOpenPatent={onOpenPatent}
            onItemClick={readOnly ? undefined : toggleMenu}
            openItemId={menu?.id}
            drag={
              drag && {
                canDrag: drag.canDrag,
                onItemDragStart: drag.onItemDragStart,
                draggingId: drag.draggingId,
              }
            }
          />
        )}
      </div>

      {!readOnly && <EmoteButton wait={emoteWait} onOpen={onEmote} />}
      {onForge && <ForgeButton equipment={player.equipment} disabled={!canForge} onOpen={onForge} />}
      {onCasino && (
        <CasinoButton centered={Boolean(onForge)} disabled={!canGamble} lots={lots} onOpen={onCasino} />
      )}

      {/* w trakcie przeciągania okienko żetonu się chowa */}
      {menuItem && !drag?.draggingId && (
        <ItemMenu
          item={menuItem}
          chainFill={getChainFill(player, menuItem.id)}
          anchor={menu}
          onClose={closeMenu}
          onFlip={() => onFlipItem(menuItem.id)}
        />
      )}
    </section>
  );
}

// Przycisk pod wynalazcami: pobudka śpiących (kawą albo kosztem tury).
// Widoczny, gdy ktoś śpi; aktywny tylko w mojej turze.
function WakeButton({ player, onWake }) {
  const sleeping = player.inventors.filter(needsWaking).length;
  if (sleeping === 0) return null;

  return (
    <button
      type="button"
      className="game-wake"
      disabled={!onWake}
      onClick={onWake ?? undefined}
      title={onWake ? undefined : t("Budzić naukowców można tylko w swojej turze")}
    >
      <span className="game-wake__icon" aria-hidden="true" />
      {t("Obudź śpiących")}
      <span className="game-wake__count">
        {sleeping}/{player.inventors.length}
      </span>
    </button>
  );
}

// Skrót widoczny przed rozwinięciem gracza: ile ma patentów i przedmiotów
function PlayerSummary({ player }) {
  const stats = [
    {
      id: "patents",
      count: player.inventions.length,
      label: tn(player.inventions.length, t("patent|patenty|patentów")),
    },
    {
      id: "items",
      count: player.equipment.length,
      label: tn(player.equipment.length, t("przedmiot|przedmioty|przedmiotów")),
    },
  ];

  return (
    <ul className="game-summary">
      {stats.map(({ id, count, label }) => (
        <li
          key={id}
          className={`game-summary__stat game-summary__stat--${id}`}
          title={`${count} ${label}`}
        >
          <span className="game-summary__icon" aria-hidden="true" />
          <span className="game-summary__count">{count}</span>
          <span className="game-summary__label">{label}</span>
        </li>
      ))}
    </ul>
  );
}

// Karta gracza po lewej, z rozwijanymi szczegółami. Przerysowuje się tylko, gdy coś się u niego zmieni
// mail: gracz z mojej drużyny: "idle", "open" (właśnie coś przeciągam) albo "ready" (trzymam to nad
// jego kartą); inaczej null. teamScore, mailLeft: patrz PlayerHeader
// covered: jego naukowcy, przedmioty i patenty są zabite dechami (Szemrany), więc nie widać też, za co ma punkty
const OpponentCard = memo(function OpponentCard({
  player,
  covered,
  teamScore,
  mail,
  mailLeft,
  isActive,
  isPicking,
  isOpen,
  onToggle,
  onOpenPatent,
  onOpenInventor,
  onOpenPoints,
  onOpenProfession,
  waking,
  leonardo,
  upgrade,
}) {
  const detailsId = `player-${player.id}-details`;

  return (
    <section
      data-loot-target={`player-${player.id}`}
      data-drop-mate={mail ? player.id : undefined}
      style={{ "--player": player.color }}
      className={[
        "game-panel",
        "game-opponent",
        isActive && "game-player--active",
        isPicking && "game-player--picking",
        isOpen && "game-opponent--open",
        mail && `game-opponent--mail-${mail}`,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* rozwinięta karta: Leonardo przenosi się pod portrety, bo w nagłówku nie ma miejsca */}
      <PlayerHeader
        player={player}
        teamScore={teamScore}
        mailLeft={mail && mailLeft}
        leonardo={leonardo && !isOpen}
        onOpenPoints={covered ? undefined : onOpenPoints}
      />
      {isOpen && (
        <div className="game-opponent__details" id={detailsId}>
          {covered ? (
            <BoardedInventors name={player.name}>
              {leonardo && (
                <span className="game-inventors__leonardo">
                  <LeonardoBadge size={40} />
                </span>
              )}
            </BoardedInventors>
          ) : (
            <Inventors
              player={player}
              waking={waking}
              upgrade={upgrade}
              onOpen={onOpenInventor}
              leonardo={leonardo}
            />
          )}
          {covered ? (
            <BoardedStash name={player.name} rows={4} />
          ) : (
            <EquipmentTabs player={player} compact onOpenPatent={onOpenPatent} />
          )}
        </div>
      )}
      <div className="game-opponent__footer">
        {!isOpen && (covered ? <BoardedStash name={player.name} rows={2} /> : <PlayerSummary player={player} />)}
        <button
          type="button"
          className="game-opponent__toggle"
          aria-expanded={isOpen}
          aria-controls={isOpen ? detailsId : undefined}
          aria-label={`${isOpen ? t("Zwiń") : t("Rozwiń")}: ${player.name}`}
          onClick={() => onToggle(player.id)}
        >
          <span className="game-opponent__toggle-text">
            {isOpen ? t("Zwiń") : t("Rozwiń")}
          </span>
        </button>
        {player.profession && (
          <span className="game-opponent__profession">
            <ProfessionBadge player={player} small onOpen={onOpenProfession} />
          </span>
        )}
      </div>
    </section>
  );
});

// Lista graczy po lewej: pozostali, a gdy przy ekranie gra kilka osób, wszyscy
// upgrade: bot właśnie ulepsza { playerId, inventorId, statIndex, done }; jego karta się rozwija,
// a potem wraca do tego, co wybrał gracz; revealId: ten gracz właśnie coś wykuł, więc też
// pickerId: kto teraz wybiera nagrodę (wtedy świeci jego karta, a nie tego, kto ma turę)
// teamScoreOf(gracz), mailOf(gracz), isCovered(gracz): patrz OpponentCard
export function Opponents({
  label,
  players,
  isCovered,
  teamScoreOf,
  mailOf,
  mailLeft,
  activePlayerId,
  pickerId,
  onOpenPatent,
  onOpenInventor,
  onOpenPoints,
  onOpenProfession,
  waking,
  leonardoId,
  upgrade,
  revealId,
}) {
  // Naraz rozwinięty jest najwyżej jeden gracz
  const [chosenId, setOpenId] = useState(null);
  const toggle = useCallback((id) => setOpenId((open) => (open === id ? null : id)), []);
  const openId = upgrade?.playerId ?? revealId ?? chosenId;

  // Im więcej graczy, tym ciaśniejszy układ; rozwijanie go nie zmienia, więc nic nie skacze
  let density = "tight";
  if (players.length <= 3) density = "normal";
  if (players.length <= 2) density = "roomy";

  return (
    <aside
      className={[
        "game__side game-opponents",
        `game-opponents--${density}`,
        players.some((player) => player.group !== null) && "game-opponents--teams",
        openId !== null && "game-opponents--has-open",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={label}
    >
      {players.map((player) => (
        <OpponentCard
          key={player.id}
          player={player}
          covered={isCovered(player)}
          teamScore={teamScoreOf(player)}
          mail={mailOf(player)}
          mailLeft={mailLeft}
          isActive={!pickerId && player.id === activePlayerId}
          isPicking={player.id === pickerId}
          isOpen={player.id === openId}
          leonardo={player.id === leonardoId}
          onOpenPatent={onOpenPatent}
          onOpenInventor={onOpenInventor}
          onOpenPoints={onOpenPoints}
          onOpenProfession={onOpenProfession}
          waking={waking}
          upgrade={upgrade?.playerId === player.id ? upgrade : undefined}
          onToggle={toggle}
        />
      ))}
    </aside>
  );
}
