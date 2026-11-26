import { useEffect, useState } from "react";

/** Horário atual que se atualiza sozinho (mantém o render puro, sem chamar Date.now() direto). */
export function useAgora(intervaloMs = 60_000) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setAgora(Date.now()), intervaloMs);
    return () => window.clearInterval(id);
  }, [intervaloMs]);
  return agora;
}
