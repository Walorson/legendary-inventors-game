import { useCallback, useState } from "react";

// Okno nad stołem: [co pokazuje (null = zamknięte), otwórz, zamknij]
export default function useWindow() {
  const [value, open] = useState(null);
  const close = useCallback(() => open(null), []);
  return [value, open, close];
}
