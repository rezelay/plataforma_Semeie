import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { aoPerderAutenticacao, aoRenovarSessao, lerSessao, renovarSessao, salvarSessao, type Sessao } from "@/api/client";
import { authApi } from "@/api/endpoints";
import type { Usuario } from "@/api/types";

interface AuthValue {
  usuario: Usuario | null;
  entrar: (email: string, senha: string) => Promise<Usuario>;
  sair: (mensagem?: string) => void;
  atualizarUsuario: (usuario: Usuario) => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Sessao | null>(() => lerSessao());
  // O JWT só existe em memória: ao abrir ou recarregar o site, tenta recuperar a sessão pelo cookie HttpOnly.
  const [carregando, setCarregando] = useState(() => lerSessao() === null);
  const navigate = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();

  const sair = useCallback(
    (mensagem?: string) => {
      // Revoga o token de atualização no servidor (e apaga o cookie). Falha de rede não impede sair localmente.
      authApi.sair().catch(() => undefined);
      salvarSessao(null);
      setSessao(null);
      qc.clear();
      if (mensagem) toast.info(mensagem);
    },
    [qc],
  );

  // Recuperação da sessão ao abrir o site e renovação do JWT (quando renovado, o estado acompanha).
  useEffect(() => {
    aoRenovarSessao(setSessao);
    if (lerSessao() === null) {
      renovarSessao().finally(() => setCarregando(false));
    }
    return () => aoRenovarSessao(null);
  }, []);

  // Ao receber 401 com token (sessão encerrada), volta ao login guardando a página atual.
  useEffect(() => {
    aoPerderAutenticacao(() => {
      setSessao(null);
      qc.clear();
      toast.error("Sua sessão expirou. Entre novamente para continuar.", { id: "sessao-expirada" });
      const destino = location.pathname + location.search;
      navigate(`/entrar?voltar=${encodeURIComponent(destino)}`, { replace: true });
    });
    return () => aoPerderAutenticacao(null);
  }, [navigate, location.pathname, location.search, qc]);

  // Renova o JWT um pouco antes de vencer, mesmo sem nenhuma requisição. Se não for possível (logout em outro lugar,
  // conta desativada, cookie expirado), encerra a sessão local.
  useEffect(() => {
    if (!sessao) return;
    const restante = new Date(sessao.expiraEm).getTime() - Date.now();
    const espera = Math.min(Math.max(restante - 60_000, 5_000), 2 ** 31 - 1);
    const id = window.setTimeout(() => {
      renovarSessao().then((nova) => {
        if (nova) return;
        sair("Sua sessão expirou. Entre novamente para continuar.");
        navigate("/entrar", { replace: true });
      });
    }, espera);
    return () => window.clearTimeout(id);
  }, [sessao, sair, navigate]);

  const entrar = useCallback(
    async (email: string, senha: string) => {
      const resposta = await authApi.login(email, senha);
      qc.clear();
      salvarSessao(resposta);
      setSessao(resposta);
      return resposta.usuario;
    },
    [qc],
  );

  const atualizarUsuario = useCallback((usuario: Usuario) => {
    setSessao((atual) => {
      if (!atual) return atual;
      const nova = { ...atual, usuario };
      salvarSessao(nova);
      return nova;
    });
  }, []);

  const valor = useMemo(
    () => ({ usuario: sessao?.usuario ?? null, entrar, sair, atualizarUsuario }),
    [sessao, entrar, sair, atualizarUsuario],
  );
  // Enquanto a sessão é recuperada, não mostra nada: evita piscar a tela de login para quem já está logado.
  if (carregando) return null;
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error("useAuth precisa estar dentro de AuthProvider.");
  return contexto;
}
