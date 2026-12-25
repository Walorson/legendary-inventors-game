import Team from "../model/Team"
import Inventor from "../model/Inventor"

// new Inventor(nazwa, statystyki, zadanie do Oświecenia, punkty za zadanie)
// Zadanie wymaga tylu ulepszeń, ile daje punktów (3, 6 albo 9), więc droższe jest zawsze trudniejsze.
// Równowagę drużyn sprawdza scripts/simulate-games.mjs.
export const xxCenturyTeam = new Team(
    "XX Century",
    "xx-century-team",
    [
        new Inventor("Nikola Tesla", [0, 0, 2, 0], [2, 1, 4, 1], 6),
        new Inventor("Albert Einstein", [1, 0, 0, 1], [4, 2, 2, 3], 9),
        new Inventor("Thomas Edison", [1, 0, 1, 0], [2, 1, 2, 0], 3),
        new Inventor("Marie Skłodowska-Curie", [1, 1, 0, 0], [2, 2, 1, 0], 3)
    ]
)

export const modernTeam = new Team(
    "Modern",
    "modern-team",
    [
        new Inventor("Benjamin Franklin", [1, 0, 1, 0], [4, 0, 3, 1], 6),
        new Inventor("James Watt", [0, 0, 2, 0], [1, 1, 3, 0], 3),
        new Inventor("Ada Lovelace", [0, 0, 1, 1], [0, 0, 2, 3], 3),
        new Inventor("Antoine Lavoisier", [0, 2, 0, 0], [2, 4, 2, 3], 9)
    ]
)

export const earlyModernTeam = new Team(
    "Early Modern",
    "early-modern-team",
    [
        new Inventor("Isaac Newton", [1, 0, 1, 0], [3, 2, 3, 3], 9),
        new Inventor("Blaise Pascal", [0, 0, 1, 1], [0, 0, 3, 2], 3),
        new Inventor("Galileo Galilei", [1, 1, 0, 0], [3, 2, 1, 2], 6),
        new Inventor("Robert Boyle", [0, 2, 0, 0], [1, 4, 0, 0], 3)
    ]
)

export const medievalTeam = new Team(
    "Medieval",
    "medieval-team",
    [
        new Inventor("Johannes Gutenberg", [0, 0, 2, 0], [0, 2, 3, 0], 3),
        new Inventor("Hildegard von Bingen", [1, 1, 0, 0], [2, 4, 2, 0], 6),
        new Inventor("Nicole Oresme", [1, 0, 0, 1], [3, 2, 3, 3], 9),
        new Inventor("Leonardo Fibonacci", [0, 0, 1, 1], [1, 0, 2, 2], 3)
    ]
)

export const anquityTeam = new Team(
    "Anquity",
    "anquity-team",
    [
        new Inventor("Archimedes", [1, 0, 1, 0], [2, 0, 4, 2], 6),
        new Inventor("Arystoteles", [1, 1, 0, 0], [1, 2, 1, 1], 3),
        new Inventor("Hippocratis", [0, 2, 0, 0], [1, 3, 1, 0], 3),
        new Inventor("Hypatia", [1, 0, 0, 1], [3, 2, 2, 4], 9)
    ]
)

// Wszystkie zestawy do losowania na początku gry
export const TEAMS = [xxCenturyTeam, modernTeam, earlyModernTeam, medievalTeam, anquityTeam]

// Polskie nazwy drużyn (klucz: Team.name)
export const TEAM_LABELS = {
    "XX Century": "XX wiek",
    "Modern": "Nowożytność",
    "Early Modern": "Wczesna nowożytność",
    "Medieval": "Średniowiecze",
    "Anquity": "Starożytność",
}

// Wynalazczynie: przy wyborze i budzeniu słychać damskie "hmm" (pozostali: męskie)
export const FEMALE_INVENTORS = new Set([
    "Marie Skłodowska-Curie",
    "Ada Lovelace",
    "Hildegard von Bingen",
    "Hypatia",
])
