/* Serwer gry sieciowej: tylko zapytania, bez strony. Pokoje i ruchy idą przez Socket.IO (rooms.js),
   a grę rysuje React z Vite (npm run dev, port 5173).
     npm run server – ten serwer, port 3000 (inny: zmienna PORT)
   Adresy: GET / (stan serwera), GET /api/rooms (lista pokoi) */

import { createServer } from "node:http";
import express from "express";
import { Server } from "socket.io";
import { attachRooms } from "./rooms.js";

const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.disable("x-powered-by");
const http = createServer(app);

// Strona działa pod innym adresem niż serwer, więc wolno pytać z każdego.
// Nie ma tu ciasteczek: gracza rozpoznaje token, który zna tylko jego przeglądarka.
const io = new Server(http, { cors: { origin: "*" }, maxHttpBufferSize: 20_000 });
const { listRooms } = attachRooms(io);

app.use((_request, response, next) => {
  response.set("Access-Control-Allow-Origin", "*");
  next();
});
app.get("/", (_request, response) => response.json({ status: "ok", rooms: listRooms().length }));
app.get("/api/rooms", (_request, response) => response.json(listRooms()));
app.use((_request, response) => response.status(404).json({ error: "not found" }));

http.on("error", (error) => {
  console.error(
    error.code === "EADDRINUSE"
      ? `Port ${PORT} jest zajęty. Zamknij drugi serwer albo ustaw inny port w zmiennej PORT.`
      : error
  );
  process.exit(1);
});

http.listen(PORT, () => console.log(`Serwer gry słucha na porcie ${PORT}. Grę otwórz przez: npm run dev`));
