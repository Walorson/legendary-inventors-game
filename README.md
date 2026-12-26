# legendary-inventors
A digital version of the board game "Legendary Inventors"

## Uruchamianie u siebie
```
npm install
npm run dev      # gra: http://localhost:5173
npm run server   # serwer gry sieciowej: port 3000
```

## Publikacja
Strona stoi na GitHub Pages, a serwer gry sieciowej na Renderze. Ustawia się to raz:

1. **Render:** New → Blueprint, wybierz to repozytorium. Ustawienia są w `render.yaml`. Skopiuj adres serwera (`https://….onrender.com`).
2. **GitHub:** Settings → Secrets and variables → Actions → Variables: dodaj `SERVER_URL` z tym adresem.
3. **GitHub:** Settings → Pages → Source: **GitHub Actions**.

Potem każdy push na `master` sam publikuje nową wersję. Pierwszy raz można ją też uruchomić ręcznie: Actions → Strona gry → Run workflow.
