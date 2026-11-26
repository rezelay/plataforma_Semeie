import type { PerfilUsuario } from "@/api/types";

/** Página inicial de cada perfil depois do login. */
export const inicioDoPerfil: Record<PerfilUsuario, string> = {
  Doador: "/doador",
  Organizacao: "/organizacao",
  Administrador: "/admin",
};
