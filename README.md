# legendary-inventors
A digital version of the board game "Legendary Inventors"

## Uruchamianie u siebie
```
npm install
npm run dev      # gra: http://localhost:5173
npm run server   # serwer gry sieciowej: port 3000
```

## Aplikacja na Windows x64 (Tauri 2)

Do budowania potrzebujesz Node.js, Rust stable (MSVC), Visual Studio Build Tools z C++ i Windows SDK oraz WebView2. Po instalacji zależności przez `npm ci` uruchom w katalogu projektu:

- `npm run desktop` buduje interfejs i otwiera okno deweloperskie. F11 przełącza pełny ekran, Alt+F4 zamyka okno.
- `npm run desktop:dist` tworzy instalator `release/Legendary-Inventors-Setup-<wersja>.exe`. Numer wydania pochodzi z `src/version.js`.
- `npm run desktop:build` przygotowuje sam interfejs w `dist-desktop/renderer`. Sharp i FFmpeg kompresują kopie większych obrazów i dłuższych nagrań. Oryginały w `src/assets` pozostają bez zmian.

Gra korzysta z systemowego WebView2. Jeśli go brakuje, instalator potrzebuje internetu do pobrania środowiska. Gra lokalna i samouczek działają bez serwera. Ustawienia i postęp są przechowywane oddzielnie od przeglądarki i poprzedniej wersji Electron. Dodatkowe fonty dla języków ukraińskiego, chińskiego i koreańskiego są pobierane online.


Domyślnie gra sieciowa używa tego samego serwera co wersja WWW (`https://legendarni-wynalazcy.onrender.com`). Żeby przetestować własny serwer, uruchom `npm run server`, wpisz `VITE_SERVER_URL=http://localhost:3000` do `.env.desktop.local` i ponownie zbuduj aplikację. Usuń ten wpis przed zbudowaniem wydania dla serwera publicznego.


## Publikacja
Strona stoi na GitHub Pages, a serwer gry sieciowej na Renderze. Ustawia się to raz:

1. **Render:** New → Blueprint, wybierz to repozytorium. Ustawienia są w `render.yaml`. Skopiuj adres serwera (`https://….onrender.com`).
2. **GitHub:** Settings → Secrets and variables → Actions → Variables: dodaj `SERVER_URL` z tym adresem.
3. **GitHub:** Settings → Pages → Source: **GitHub Actions**.

Potem każdy push na `master` sam publikuje nową wersję. Pierwszy raz można ją też uruchomić ręcznie: Actions → Strona gry → Run workflow.
