import type { CategoriaAlimento } from "@/api/types";
import imgCestas from "@/assets/campanha-cestas.webp";
import imgComunidade from "@/assets/campanha-comunidade.webp";
import imgFrescos from "@/assets/campanha-frescos.webp";
import { useAuth } from "@/auth/AuthContext";

/** A API não guarda imagem de campanha: usamos as fotos do protótipo conforme a categoria. */
export function imagemDaCategoria(categoria: CategoriaAlimento) {
  if (categoria === "Hortifruti" || categoria === "Paes" || categoria === "Laticinios") return imgFrescos;
  if (categoria === "CestaBasica" || categoria === "Graos" || categoria === "Enlatados") return imgCestas;
  return imgComunidade;
}

/** Doador vai direto para "Apoiar campanha"; visitante entra antes; outros perfis veem o detalhe. */
export function useDestinoApoio() {
  const { usuario } = useAuth();
  return (campanhaId: string) => {
    const apoiar = `/doador/campanhas/${campanhaId}/apoiar`;
    if (!usuario) return `/entrar?voltar=${encodeURIComponent(apoiar)}`;
    return usuario.perfil === "Doador" ? apoiar : `/campanhas/${campanhaId}`;
  };
}
