import { t } from "../i18n";

/* Zmiany w wydaniach, od najnowszego, pokazywane w menu (Changelog.jsx). Numer bieżącego: version.js.
   Nowa zmiana to nowa linijka w odpowiednim wydaniu i tłumaczenia w i18n/locales.
   Grupa bez tytułu to sama lista pod numerem wydania. */

export const RELEASES = [
  {
    version: "1.2.2",
    groups: [
      {
        get items() {
          return [
            t("Nowy tryb gry Profesje: każdy gracz ma inną profesję, wybraną albo wylosowaną. Odznakę z pytajnikiem widać w panelu gracza: najechanie mówi w skrócie, co ona daje, a kliknięcie otwiera dokładne zasady."),
            t("Nobel: raz na erę za zdobycie Leonarda da Vinci dostaje losowo 3, 4 albo 5 punktów, a w szybkiej grze 1, 2 albo 3."),
            t("Mistrz dokumentacji: każdy łańcuch w sekwencji podwaja punkty za nią, razem najwyżej ×4."),
            t("Naukowiec: do Oświecenia potrzebuje o 4 ulepszenia mniej i ma drugi, trudniejszy poziom, Nirwanę. Daje ona 3 razy tyle punktów (w szybkiej grze 2 razy), budzi cały zespół i wzmacnia wynalazcę na stałe. Oświeconych musi budzić dwa razy."),
            t("Kredyt senny: używa wynalazcy do trzech razy, zanim ten zaśnie. Pierwsze użycie nic nie kosztuje, po drugim spada mu wybrana statystyka, a przy trzecim każdy klocek może wypaść."),
            t("Udziałowiec: raz na erę używa w jednej turze dwóch wynalazców, a żeton dwóch dowolnych klocków daje mu cztery."),
            t("Nowy tryb gry Mieszane składy: każdy dostaje czterech wynalazców wylosowanych ze wszystkich epok. Zamiast drużyny wybiera się kolor, a wynalazcy go przejmują."),
            t("Emotki w kole emotek są mniejsze i nie wystają poza jego tarczę."),
            t("W opcjach nie ma już języka chińskiego i koreańskiego."),
          ];
        },
      },
    ],
  },
  {
    version: "1.2.1",
    groups: [
      {
        get items() {
          return [
            t("Funkcja eksperymentalna Hazard: patenty przegrane na ruletce trafiają na rynek w kasynie. Każdy może tam wykupić także patent przegrany przez innego gracza: zwykły za 2 dowolne żetony, podwojony za 3, poczwórny za 4 i tak dalej."),
            t("Na ostatnie ulepszenia przed podliczeniem punktów jest 15 sekund zamiast 10. W tym czasie można kręcić ruletką i kuć w kuźni, a przyciski do nich są na kartce z odliczaniem."),
            t("Ruletka puszczona przed końcem tego czasu kręci się do końca. Swój czas dostaje też gracz bez żetonów, jeśli ma patent do postawienia."),
          ];
        },
      },
    ],
  },
  {
    version: "1.2",
    groups: [
      {
        get items() {
          return [
            t("Nowy, krótszy tutorial: jedno zdanie na krok. Prowadzi przez całą pierwszą erę, pokazuje sekwencję i łańcuch, a na końcu rozdanie drugiej ery."),
            t("Eureka: wszyscy widzą, kto gdzie włożył klocki, ile weszło, a ile nie. Na początku ery widać po jednym polu na trzech losowych kartach, a co turę odkrywa się następne."),
            t("Szemrany: deski zasłaniają też naukowców innych graczy i nie widać, kiedy ich ulepszają albo budzą."),
            t("Funkcja eksperymentalna Hazard: postaw patent na ruletce. Możesz podwoić jego punkty, wygrać ulepszenie albo stracić patent. Kasyno co erę wygląda inaczej."),
            t("Funkcja eksperymentalna Częściowe zadanie: każda ukończona statystyka naukowca od razu daje 1/4 punktów jego zadania."),
            t("Funkcja eksperymentalna Brak zmian: z końcem tury przepadają nieużyte żetony gracza."),
            t("Trwającą grę można oglądać: na liście pokoi kliknij „Obserwuj grę”."),
            t("W pokoju jest przycisk „Zaproś graczy” z listą wszystkich, którzy mają teraz otwartą grę. Zaproszenie wpuszcza do pokoju bez hasła."),
            t("Kto pierwszy raz otwiera grę, dostaje losowy pseudonim. Można go zmienić w opcjach."),
            t("W kole emotek są trzy nowe: Newton, Skłodowska-Curie i Franklin, każda z własnym dźwiękiem."),
            t("Gra jest lżejsza: szybciej się uruchamia i mniej obciąża komputer, a wygląda i działa tak samo."),
            t("Gra zajmuje prawie o połowę mniej miejsca: muzyka, dźwięki i obrazy są lepiej skompresowane."),
            t("Przyciski w menu są szersze, więc mieszczą się na nich wszystkie napisy, także przy największej czcionce."),
            t("Gdy ktoś straci połączenie pod koniec gry sieciowej, jego miejsce w pokoju zwalnia się i nie blokuje następnej gry."),
          ];
        },
      },
    ],
  },
  {
    version: "1.1.3",
    groups: [
      {
        get items() {
          return [
            t("Tryb „Ukryte wynalazki” zastąpiły dwa nowe: Szemrany i Eureka."),
            t("Szemrany: przedmioty i patenty w panelach innych graczy są zabite dechami, więc nie wiesz, co mają ani ile. W trybie drużynowym widzisz rzeczy swojej drużyny."),
            t("Eureka: wymagania i żetony wynalazków są ukryte aż do ukończenia, a klocki wkładasz w ciemno. Tylko Ty widzisz, co z Twoich klocków się zmieściło."),
            t("W trybie Eureka na karcie są półprzezroczyste pola na notatki: stawiasz na nich znaczniki w kolorach graczy, także poza swoją turą. Inni ich nie widzą."),
            t("Przeplatanka (dawniej zapowiadany Shuffle): co erę Twój zestaw naukowców, razem z ulepszeniami, przechodzi do innego losowego gracza. Zestawy przychodzą wypoczęte."),
            t("W Przeplatance punkty za zadanie naukowca zostają u gracza, który je dokończył. Przedmioty i patenty nie zmieniają właściciela."),
            t("Gracze, którzy zostawili „–” zamiast numeru drużyny, na starcie gry trafiają losowo na wolne miejsca w drużynach."),
          ];
        },
      },
    ],
  },
  {
    version: "1.1.2.1",
    groups: [
      {
        get items() {
          return [
            t("Pokój i tworzenie gry mieszczą się na ekranie. Gdy opcji jest za dużo, przewija się tylko ich lista, a gracze, czat i przyciski zostają na miejscu."),
          ];
        },
      },
    ],
  },
  {
    version: "1.1.2",
    groups: [
      {
        get items() {
          return [
            t("Nowy tryb „Ukryte wynalazki”: karty na stole są zabite dechami i nie widać, co to za wynalazek ani czego wymaga. Deski odpadają, gdy ktoś włoży pierwsze klocki."),
            t("W tym trybie żetony-nagrody też są ukryte: zobaczysz je dopiero po ukończeniu wynalazku. Boty również nic nie widzą."),
            t("Przy tworzeniu gry widać zapowiedź trybu Shuffle, w którym co erę gracze zamieniają się wynalazcami. Na razie nie da się go włączyć."),
            t("Przycisk „Stwórz grę” w menu nazywa się teraz „Graj”."),
            t("W podsumowaniu gry widać, ile trwał mecz."),
            t("Na patencie jest numer do sekwencji, taki sam jak na karcie wynalazku."),
          ];
        },
      },
    ],
  },
  {
    version: "1.1.1",
    groups: [
      {
        get items() {
          return [
            t("W czasie Twojej tury brzeg ekranu lekko świeci Twoim kolorem."),
            t("Napis, czyja jest tura, jest większy."),
            t("Na wybór nagrody nie ma już limitu czasu."),
            t("Przy wyborze nagrody od razu widać, kto teraz wybiera: tabliczka z nazwą, ramka okna i panel gracza mają jego kolor."),
            t("Gdy nagrodę wybiera ktoś inny, okno można zminimalizować i obejrzeć stół. Otworzy się samo, gdy przyjdzie Twoja kolej."),
            t("Odrzucone elementy są szare i już nie świecą."),
            t("Emotki mieszczą się na ekranie także wtedy, gdy panel gracza jest rozwinięty."),
            t("Kliknij Leonarda da Vinci, a dostanie packą na muchy i zacznie krzyczeć."),
          ];
        },
      },
    ],
  },
  {
    version: "1.1",
    groups: [
      {
        title: "Quality of Life", // tak samo we wszystkich językach
        get items() {
          return [
            t("17 nowych wynalazków: flet, kości do gry, kaganek, pług, zegar słoneczny, zegar świecowy, karty do gry, sztuczne ognie, lustro szklane, bateria, konserwa, chronometr morski, żelbeton, gramofon, zegar kwarcowy, panele słoneczne i smartwatch."),
            t("Wynalazki mają poprawione kategorie, więc część kart ma teraz inny numer do sekwencji."),
            t("Na początku każdej tury ekran na chwilę zabarwia się kolorem gracza. Czas rusza dopiero potem."),
            t("Swoją turę poznasz też po dźwięku dzwonka."),
            t("Przez ostatnie 5 sekund Twojej tury zegarek rośnie i tyka coraz głośniej."),
            t("Kto nie zdąży z turą, temu zasypia losowy wynalazca. Widzą to wszyscy gracze."),
            t("Na wybór nagrody jest 10 sekund. Potem gra sama przydziela jedną z dostępnych."),
            t("Kolor gracza jest taki sam jak kolor jego wynalazców."),
            t("Emotki nie zasłaniają już otwartych okien."),
            t("Trzycyfrowe punkty zwycięstwa mieszczą się obok nazwy gracza."),
            t("Drużyny są po lewej, w wyróżnionej ramce, a obok nich liczba graczy i czas na turę."),
            t("Limit czasu na turę jest domyślnie włączony i wynosi 45 sekund."),
            t("Zniknęła opcja startu z oświeconymi wynalazcami."),
            t("Krzyżyk do wyrzucania gracza nie zasłania już jego nazwy."),
            t("Nazwa pokoju jest w ramce, a obok niej widać duże odliczanie do startu."),
            t("Czat jest w ramce, po nazwie gracza jest dwukropek, a wiadomości różnych graczy są bardziej rozsunięte."),
            t("Leonardo da Vinci wygląda teraz jak stary wynalazca i lata na skrzydłach własnej machiny."),
            t("W menu widać numer wersji i jest przycisk z listą zmian."),
            t("Dzwonek na początku tury jest o połowę cichszy."),
            t("Na liście pokoi widać, jakie tryby gry są włączone."),
            t("Gdy serwer gry działa w starszej wersji, pokój o tym informuje, zamiast po cichu odznaczać tryby gry."),
            t("Przyciski w menu są trochę niższe, więc wszystko mieści się na ekranie."),
            t("Przy tworzeniu gry nazwy kategorii są wyróżnione, a pytajnik przy każdym trybie krótko wyjaśnia, co on robi."),
            t("Po ukończeniu wynalazku Leonardo nadlatuje za każdym razem inaczej: ma siedem różnych nalotów. Ląduje przy nazwie gracza, który go otrzymuje."),
            t("Przycisk „Wylosuj wynalazców” pod listą graczy od razu przydziela każdemu losowy zestaw wynalazców. Można też zostawić opcję „Losowa”."),
          ];
        },
      },
      {
        get title() { return t("Zwykła gra"); },
        get items() {
          return [
            t("Po każdej erze oprócz ostatniej gracz na ostatnim miejscu wybiera 2 z 6 żetonów: ulepszenie 2, 3 albo 4, kawę, dwa dowolne klocki albo łańcuch."),
          ];
        },
      },
      {
        get title() { return t("Szybka gra"); },
        get items() {
          return [
            t("Nowy tryb przy tworzeniu gry: w każdej erze na stole leży o jeden wynalazek więcej, niż jest graczy."),
            t("Po każdej erze każdy gracz wybiera w swoim oknie dwie statystyki dowolnych wynalazców i podnosi je o 1. Tej samej statystyki nie można podnieść dwa razy po jednej erze."),
            t("W oknie ulepszeń po erze statystyki są na zegarach, a czerwone pole pokazuje cel zadania wynalazcy."),
            t("Zadania wynalazców dają 3, 6 albo 9 punktów zamiast 6, 12 i 18."),
            t("Sekwencja nie musi zaczynać się od 0 i może być ich kilka. Na przykład 3, 4, 5 daje 4 punkty, 7, 8, 9 kolejne 4, a połączone łańcuchem dają razem 14."),
          ];
        },
      },
      {
        get title() { return t("Tryb drużynowy"); },
        get items() {
          return [
            t("Nowy tryb przy tworzeniu gry: dwie drużyny po dwóch graczy. Numer drużyny wybiera się przy nazwie gracza. Można też ustawić „–”, a wtedy gracz przed startem dostanie wolne miejsce w drużynie."),
            t("W grze sieciowej numer drużyny każdy wybiera sobie sam, twórca pokoju nie zmienia go innym. Może za to wylosować drużyny przyciskiem pod listą graczy."),
            t("Drużyny grają na zmianę."),
            t("Pod nazwą każdego gracza widać jego drużynę i sumę jej punktów."),
            t("Poczta gołębia: żeton albo patent przeciągnięty na panel gracza z drużyny trafia do jego ekwipunku. W jednej erze można wysłać 2 żetony, a patenty bez limitu."),
            t("Pocztę nosi mechaniczny gołąb: łapie żeton, robi szybką pętlę w powietrzu i z impetem wpada do ekwipunku, znikając w dymie i kurzu."),
            t("Gdy gołąb wysłał już 2 żetony w tej erze, a dostanie kolejny, denerwuje się i macha skrzydłami, aż lecą pióra."),
            t("Boty oddają swojej drużynie żetony, których nie używają od kilku tur."),
            t("Po każdej erze oprócz ostatniej każdy gracz przegrywającej drużyny dostaje 1 losowy żeton."),
            t("Gdy wynalazek zrobi sama jedna drużyna, jej gracz z największym udziałem dostaje także trzecią nagrodę, której nikt nie wybrał."),
            t("Punkty każdego gracza sumują się do drużyny. Wygrywa cała drużyna, a w podsumowaniu widać wynalazców wszystkich jej graczy."),
            t("Statystyki na końcu gry pokazują, ile żetonów i patentów wysłał każdy gracz."),
          ];
        },
      },
      {
        get title() { return t("Funkcje eksperymentalne"); },
        get items() {
          return [
            t("Kuźnia ulepszeń: włącza się ją przy tworzeniu gry. W czasie gry otwiera ją kowadło w lewym dolnym rogu panelu gracza albo klawisz C, także poza swoją turą."),
            t("Z dwóch ulepszeń powstaje jedno o sumie ich wartości, najwyżej 5, na przykład 1 + 1 = 2 albo 2 + 3 = 5. Żetony można odwracać w kuźni."),
            t("Za wykucie żetonu jest tyle punktów zwycięstwa, ile wynosi jego wartość."),
            t("Płytka przepisu pokazuje u góry nowy żeton i punkty za niego, a niżej żetony, które się zużyją."),
            t("Wykute żetony mają stalową obręcz i młotek w rogu. Nie można ich kuć dalej."),
            t("Przycisk kuźni to teraz mosiężne palenisko z zębatym obrzeżem. Świeci, gdy masz z czego kuć. W czasie kucia ciężki młot spada na kowadło z góry pięć razy, z iskrami, ogniem i parą."),
          ];
        },
      },
    ],
  },
];
