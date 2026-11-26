import { useAuth } from "./AuthContext";
import { inicioDoPerfil } from "./perfis";

/** "Quero doar": doador logado vai à nova doação; visitante entra antes e volta para lá. */
export function useDestinoQueroDoar() {
  const { usuario } = useAuth();
  if (!usuario) return "/entrar?voltar=%2Fdoador%2Fdoacoes%2Fnova";
  return usuario.perfil === "Doador" ? "/doador/doacoes/nova" : inicioDoPerfil[usuario.perfil];
}
