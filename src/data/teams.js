import Team from "../model/Team"
import Inventor from "../model/Inventor"
import { t } from "../i18n";

// new Inventor(nazwa, statystyki, zadanie do Oświecenia, punkty za zadanie)
// Każde potrzebne ulepszenie jest warte 2 punkty (razem 6, 12 albo 18), więc droższe zadanie jest zawsze trudniejsze.
// Równowagę drużyn sprawdza scripts/simulate-games.mjs.
export const xxCenturyTeam = new Team(
    "XX Century",
    "xx-century-team",
    [
        new Inventor("Nikola Tesla", [0, 0, 2, 0], [2, 1, 4, 1], 12),
        new Inventor("Albert Einstein", [1, 0, 0, 1], [4, 2, 2, 3], 18),
        new Inventor("Thomas Edison", [1, 0, 1, 0], [2, 1, 2, 0], 6),
        new Inventor("Marie Skłodowska-Curie", [1, 1, 0, 0], [2, 2, 1, 0], 6)
    ]
)

export const modernTeam = new Team(
    "Modern",
    "modern-team",
    [
        new Inventor("Benjamin Franklin", [1, 0, 1, 0], [4, 0, 3, 1], 12),
        new Inventor("James Watt", [0, 0, 2, 0], [1, 1, 3, 0], 6),
        new Inventor("Ada Lovelace", [0, 0, 1, 1], [0, 0, 2, 3], 6),
        new Inventor("Antoine Lavoisier", [0, 2, 0, 0], [2, 4, 2, 3], 18)
    ]
)

export const earlyModernTeam = new Team(
    "Early Modern",
    "early-modern-team",
    [
        new Inventor("Isaac Newton", [1, 0, 1, 0], [3, 2, 3, 3], 18),
        new Inventor("Blaise Pascal", [0, 0, 1, 1], [0, 0, 3, 2], 6),
        new Inventor("Galileo Galilei", [1, 1, 0, 0], [3, 2, 1, 2], 12),
        new Inventor("Robert Boyle", [0, 2, 0, 0], [1, 4, 0, 0], 6)
    ]
)

export const medievalTeam = new Team(
    "Medieval",
    "medieval-team",
    [
        new Inventor("Johannes Gutenberg", [0, 0, 2, 0], [0, 2, 3, 0], 6),
        new Inventor("Hildegard von Bingen", [1, 1, 0, 0], [2, 4, 2, 0], 12),
        new Inventor("Nicole Oresme", [1, 0, 0, 1], [3, 2, 3, 3], 18),
        new Inventor("Leonardo Fibonacci", [0, 0, 1, 1], [1, 0, 2, 2], 6)
    ]
)

export const anquityTeam = new Team(
    "Anquity",
    "anquity-team",
    [
        new Inventor("Archimedes", [1, 0, 1, 0], [2, 0, 4, 2], 12),
        new Inventor("Arystoteles", [1, 1, 0, 0], [1, 2, 1, 1], 6),
        new Inventor("Hippocratis", [0, 2, 0, 0], [1, 3, 1, 0], 6),
        new Inventor("Hypatia", [1, 0, 0, 1], [3, 2, 2, 4], 18)
    ]
)

// Wszystkie zestawy do losowania na początku gry
export const TEAMS = [xxCenturyTeam, modernTeam, earlyModernTeam, medievalTeam, anquityTeam]

// Polskie nazwy drużyn (klucz: Team.name)
export const TEAM_LABELS = {
    get "XX Century"() { return t("XX wiek"); },
    get "Modern"() { return t("Nowożytność"); },
    get "Early Modern"() { return t("Wczesna nowożytność"); },
    get "Medieval"() { return t("Średniowiecze"); },
    get "Anquity"() { return t("Starożytność"); },
}

// Wynalazczynie: przy wyborze i budzeniu słychać damskie "hmm" (pozostali: męskie)
export const FEMALE_INVENTORS = new Set([
    "Marie Skłodowska-Curie",
    "Ada Lovelace",
    "Hildegard von Bingen",
    "Hypatia",
])
