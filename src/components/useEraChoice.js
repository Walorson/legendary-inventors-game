import { useEffect, useState } from "react";
import { IDLE_GRACE } from "./gameTimings";
import useTimeout, { useCountdown } from "./useTimeout";

/* Wybór po skończonej erze, na który czekają wszyscy: ulepszenia w szybkiej grze albo żetony za ostatnie miejsce.
   W sieci każdy wybiera naraz u siebie, a przy jednym ekranie kolejni ludzie po sobie.
   leads: czy boty i nieobecnych prowadzi ten komputer; ready: czy zna już wszystkie ruchy
   limited: czy człowiek ma na to tylko `time` s; botDelay: ms namysłu bota
   send(miejsce, wybór): zatwierdza; complete(miejsce, wybór): co zatwierdzić, gdy skończy się czas
   forBot(miejsce), forAbsent(miejsce): wybór bota i tego, kto przestał odpowiadać
   endDelay: ms od ostatniego zatwierdzenia do onEnd */
export default function useEraChoice({
  era, players, online, clock, leads, ready, halted, limited,
  time, botDelay, endDelay, send, complete, forBot, forAbsent, onEnd,
}) {
  // null albo miejsca (indeksy) graczy, którzy jeszcze nie zatwierdzili
  const [seats, setSeats] = useState(null);
  const [doneEra, setDoneEra] = useState(null); // ostatnia era, po której wybór już był
  const [picks, setPicks] = useState([]); // co zaznaczam w oknie
  const [sentEra, setSentEra] = useState(null); // w sieci: era, po której już zatwierdziłem

  // Kto wybiera przy tym ekranie: w sieci ja, inaczej pierwszy człowiek, który jeszcze nie zatwierdził
  const seat = seats?.find((entry) => (online ? entry === online.seat : !players[entry].isBot)) ?? null;
  const mine = seat !== null && sentEra !== era;
  const confirm = (chosen = picks) => {
    if (online) setSentEra(era);
    else setPicks([]);
    send(seat, chosen);
  };
  useEffect(() => clock.reset(), [seat, clock]);
  useCountdown(clock, mine && limited && !halted, () => confirm(complete(seat, picks)), time * 1000, seat);

  const bot = seats?.find((entry) => players[entry].isBot) ?? null;
  useTimeout(bot !== null && leads && ready && !halted, () => send(bot, forBot(bot)), botDelay, bot);

  // Kto przestał odpowiadać, nie zatrzyma reszty
  const waiting = Boolean(seats?.length);
  useTimeout(
    Boolean(online) && waiting && leads && !halted,
    () => seats.forEach((entry) => send(entry, forAbsent(entry))),
    time * 1000 + IDLE_GRACE
  );

  useTimeout(
    seats?.length === 0,
    () => {
      setSeats(null);
      setDoneEra(era);
      onEnd();
    },
    endDelay
  );

  return {
    seats,
    waiting,
    // ta era jest jeszcze przed wyborem
    ahead: seats === null && doneEra !== era,
    seat,
    mine,
    picks,
    setPicks,
    confirm: () => confirm(),
    open: (next) => {
      setPicks([]);
      setSeats(next);
    },
    approve: (approved) => setSeats(seats.filter((entry) => entry !== approved)),
    cancel: () => setSeats(null),
    forget: () => setSentEra(null),
  };
}
