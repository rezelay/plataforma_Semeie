import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { aoPerderAutenticacao, lerSessao, salvarSessao, type Sessao } from "@/api/client";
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
  const navigate = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();

  const sair = useCallback(
    (mensagem?: string) => {
      salvarSessao(null);
      setSessao(null);
      qc.clear();
      if (mensagem) toast.info(mensagem);
    },
    [qc],
  );

  // Ao receber 401 com token (sessão expirada), volta ao login guardando a página atual.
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

  // Expira a sessão local no horário do token, mesmo sem nenhuma requisição.
  useEffect(() => {
    if (!sessao) return;
    const restante = new Date(sessao.expiraEm).getTime() - Date.now();
    const id = window.setTimeout(() => {
      sair("Sua sessão expirou. Entre novamente para continuar.");
      navigate("/entrar", { replace: true });
    }, Math.max(0, Math.min(restante, 2 ** 31 - 1)));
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
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error("useAuth precisa estar dentro de AuthProvider.");
  return contexto;
}
