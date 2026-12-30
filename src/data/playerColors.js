import { t } from "../i18n";

/* Kolory graczy: każda drużyna ma swój, w barwie tła jej kart (team-themes.css), więc kolor gracza
   zawsze zgadza się z jego wynalazcami. Jasny jest na ciemny stół, a ink to ta sama barwa jako
   atrament na papier. Klucz: Team.name. */

const TEAM_COLORS = {
  "XX Century": { color: "#f2695c", ink: "#b02a1c", get label() { return t("Czerwony"); } },
  "Modern": { color: "#dc8cf0", ink: "#8e2f9e", get label() { return t("Purpurowy"); } },
  "Early Modern": { color: "#efcf48", ink: "#80680c", get label() { return t("Żółty"); } },
  "Medieval": { color: "#6ba6ff", ink: "#1f5fb0", get label() { return t("Niebieski"); } },
  "Anquity": { color: "#6fd67f", ink: "#2f7a35", get label() { return t("Zielony"); } },
};

export const teamColor = (teamName) => TEAM_COLORS[teamName].color;
export const colorLabel = (teamName) => TEAM_COLORS[teamName].label;

// Miejsce przy stole w panelu tworzenia gry: kolor wybranej drużyny (losowa jeszcze go nie ma)
export const seatStyle = (teamName) => (teamName ? { "--team": teamColor(teamName) } : undefined);

// Kolor gracza czytelny na papierze (podsumowanie gry)
export const inkOf = (color) =>
  Object.values(TEAM_COLORS).find((entry) => entry.color === color)?.ink ?? color;
