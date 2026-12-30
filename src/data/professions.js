import { NIRVANA_POWER, NIRVANA_REWARD, QUICK_NIRVANA_REWARD, SLIP_CHANCE } from "../components/gameLogic";
import { t } from "../i18n";

/* Profesje (tryb gry): każdy gracz ma inną, wybraną przed grą albo wylosowaną. Zasady są w gameLogic.js
   (hasProfession), a odznaka i certyfikat w ProfessionBadge.jsx.
   about: jedno zdanie do podpowiedzi (także o innym graczu, więc bezosobowo), rules: dokładne zasady na certyfikacie */

export const PROFESSIONS = [
  {
    id: "nobel",
    get name() { return t("Nobel"); },
    get about() { return t("Raz na erę losowe punkty za zdobycie Leonarda da Vinci."); },
    get rules() {
      return [
        t("Raz na erę, gdy Leonardo da Vinci przechodzi do Ciebie od innego gracza, dostajesz losowo 3, 4 albo 5 punktów, a w szybkiej grze 1, 2 albo 3."),
        t("Leonardo trafia do tego, kto dokończy wynalazek. Jeśli już go masz, za następny wynalazek nic nie dostajesz."),
      ];
    },
  },
  {
    id: "archivist",
    get name() { return t("Mistrz dokumentacji"); },
    get about() { return t("Łańcuchy podwajają punkty z sekwencji, razem najwyżej ×4."); },
    get rules() {
      return [
        t("Każdy łańcuch w sekwencji podwaja punkty za nią, już od pierwszego. Razem najwyżej ×4."),
        t("Przykład: sekwencja od 0 do 9 daje 18 punktów, z jednym łańcuchem 36, a z dwoma lub więcej 72."),
      ];
    },
  },
  {
    id: "scientist",
    get name() { return t("Naukowiec"); },
    get about() { return t("Dużo łatwiejsze Oświecenie i drugi poziom, Nirwana, ale oświeconych trzeba budzić dwa razy."); },
    get rules() {
      return [
        t("Do Oświecenia Twoi wynalazcy potrzebują o 4 ulepszenia mniej, ale zawsze co najmniej jednego."),
        t("Nirwana jest trudniejsza: całe zadanie z karty i jeszcze jedno ulepszenie. Daje razem {times} razy tyle punktów co Oświecenie, a w szybkiej grze {quick} razy tyle.", { times: NIRVANA_REWARD, quick: QUICK_NIRVANA_REWARD }),
        t("W chwili Nirwany budzi się cały Twój zespół, a każda statystyka tego wynalazcy działa odtąd o {power} mocniej.", { power: NIRVANA_POWER }),
        t("Oświeconych i tych w Nirwanie trzeba budzić dwa razy. Po pierwszej pobudce są ospali i mają tylko statystyki, z którymi zaczynali grę."),
      ];
    },
  },
  {
    id: "credit",
    get name() { return t("Kredyt senny"); },
    get about() { return t("Wynalazca zasypia dopiero po trzecim użyciu, ale po drugim słabnie, a przy trzecim gubi klocki."); },
    get rules() {
      return [
        t("Każdego wynalazcy możesz użyć trzy razy, zanim pójdzie spać. Pierwsze użycie nic nie kosztuje."),
        t("Po drugim wybierasz statystykę, która spada mu o 1 aż do pobudki. Kto nie ma już żadnej, od razu zasypia."),
        t("Przy trzecim każdy klocek może wypaść z szansą {percent}%. Znacznik na karcie pokazuje stopień ospałości.", { percent: SLIP_CHANCE[2] * 100 }),
      ];
    },
  },
  {
    id: "shareholder",
    get name() { return t("Udziałowiec"); },
    get about() { return t("Raz na erę dwóch wynalazców w jednej turze, a żeton dowolnych klocków daje 4 klocki zamiast 2."); },
    get rules() {
      return [
        t("Raz na erę masz podwójny ruch: w jednej turze używasz dwóch wynalazców, każdego na innym wynalazku. Możesz też zakończyć turę po pierwszym."),
        t("Żeton dowolnych punktów wynalazku daje Ci 4 klocki zamiast 2."),
        t("Tym żetonem możesz dołożyć klocki także do wynalazku, na którym był już Twój wynalazca, i go dokończyć."),
      ];
    },
  },
];

export const PROFESSION_IDS = PROFESSIONS.map(({ id }) => id);
export const professionOf = (id) => PROFESSIONS.find((profession) => profession.id === id) ?? null;
