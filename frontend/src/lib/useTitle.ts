import { useEffect } from "react";

/** Define o título da aba (e o que o leitor de tela anuncia ao trocar de página). */
export function useTitle(titulo: string | undefined) {
  useEffect(() => {
    if (titulo) document.title = `${titulo} · Semeie`;
  }, [titulo]);
}
