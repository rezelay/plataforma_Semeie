import { useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import type { PerfilUsuario } from "@/api/types";
import { useAuth } from "./AuthContext";
import { inicioDoPerfil } from "./perfis";

/** Protege um grupo de rotas por perfil: sem login vai para /entrar; perfil errado vai para o próprio painel. */
export function RequireRole({ perfil }: { perfil: PerfilUsuario }) {
  const { usuario } = useAuth();
  const location = useLocation();

  if (!usuario) {
    const voltar = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/entrar?voltar=${voltar}`} replace />;
  }
  if (usuario.perfil !== perfil) return <Navigate to={inicioDoPerfil[usuario.perfil]} replace />;
  return <Outlet />;
}

/**
 * Páginas de login/cadastro: quem já chega logado vai direto para o painel.
 * O login feito na própria página não dispara este redirecionamento: a página decide o destino
 * (ex.: voltar à página pedida, ou terminar o cadastro da organização).
 */
export function RedirectIfLoggedIn() {
  const { usuario } = useAuth();
  const [chegouLogado] = useState(() => usuario);
  if (chegouLogado) return <Navigate to={inicioDoPerfil[chegouLogado.perfil]} replace />;
  return <Outlet />;
}
