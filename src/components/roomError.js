import { t } from "../i18n";

// Dlaczego serwer odmówił wejścia do pokoju, oglądania gry albo zaproszenia (błędy z server/rooms.js)
export const roomError = (error) =>
  ({
    password: t("Złe hasło, spróbuj jeszcze raz"),
    wait: t("Chwila przerwy, spróbuj za sekundę"),
    full: t("W tym pokoju nie ma już miejsca"),
    gone: t("Ten pokój już nie istnieje"),
    playing: t("W tym pokoju gra już trwa"),
    over: t("Ta gra już się skończyła"),
    busy: t("Najpierw wróć do rozpoczętej gry albo z niej wyjdź"),
    away: t("Ten gracz jest już zajęty"),
    penalty: t("Trwa kara za wyjście z gry"),
    kicked: t("Twórca pokoju wyrzucił Cię z lobby"),
    banned: t("Twórca wyrzucił Cię z tego pokoju, więc już do niego nie wejdziesz"),
    invalid: t("Podaj nazwę pokoju"),
  })[error] ?? t("Serwer nie odpowiada, spróbuj ponownie");
