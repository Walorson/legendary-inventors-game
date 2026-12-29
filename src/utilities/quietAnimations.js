/* React z góry nasłuchuje wszystkich zdarzeń, także animationiteration. Samo to sprawia, że przy
   każdym powtórzeniu każdej animacji CSS przeglądarka przelicza style ich wszystkich, zamiast
   zostawić ruch karcie graficznej. Gra z tego zdarzenia nie korzysta, więc nikt go nie słucha. */

const listen = EventTarget.prototype.addEventListener;

EventTarget.prototype.addEventListener = function (type, ...rest) {
  if (type !== "animationiteration") listen.call(this, type, ...rest);
};
