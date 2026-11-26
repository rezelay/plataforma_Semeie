import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { toast } from "sonner";
import { mensagemDeErro } from "./client";
import { campanhasApi, doacoesApi, impactoApi, notificacoesApi, organizacoesApi } from "./endpoints";

/** Chaves de cache agrupadas por recurso: invalidar ["doacoes"] atualiza todas as listas de doações. */
export const chaves = {
  impacto: ["impacto"] as const,
  campanhas: ["campanhas"] as const,
  doacoes: ["doacoes"] as const,
  organizacoes: ["organizacoes"] as const,
  notificacoes: ["notificacoes"] as const,
  conta: ["conta"] as const,
  admin: ["admin"] as const,
};

export const useImpacto = () => useQuery({ queryKey: [...chaves.impacto], queryFn: impactoApi.obter });

export const useCampanha = (id: string | undefined) =>
  useQuery({ queryKey: [...chaves.campanhas, id], queryFn: () => campanhasApi.obter(id!), enabled: !!id });

export const useDoacao = (id: string | undefined) =>
  useQuery({ queryKey: [...chaves.doacoes, "detalhe", id], queryFn: () => doacoesApi.obter(id!), enabled: !!id });

export const useOrganizacao = (id: string | null | undefined) =>
  useQuery({
    queryKey: [...chaves.organizacoes, id],
    queryFn: () => organizacoesApi.obter(id!),
    enabled: !!id,
    staleTime: 5 * 60_000,
  });

export const useMinhaOrganizacao = (enabled = true) =>
  useQuery({
    queryKey: [...chaves.organizacoes, "minha"],
    queryFn: organizacoesApi.minha,
    enabled,
    retry: (falhas, erro) => (erro as { status?: number }).status !== 404 && falhas < 2,
  });

export const useNaoLidas = (enabled: boolean) =>
  useQuery({
    queryKey: [...chaves.notificacoes, "nao-lidas"],
    queryFn: () => notificacoesApi.listar({ apenasNaoLidas: true, tamanhoPagina: 1 }),
    enabled,
    refetchInterval: 60_000,
    select: (pagina) => pagina.totalItens,
  });

/** Lista paginada que mantém a página anterior na tela enquanto a próxima carrega. */
export function useLista<T>(queryKey: QueryKey, queryFn: () => Promise<T>, enabled = true) {
  return useQuery({ queryKey, queryFn, placeholderData: keepPreviousData, enabled });
}

/**
 * Mutação com toast de sucesso/erro e invalidação de cache.
 * Erros de validação por campo são tratados pelo formulário (onError próprio) quando informado.
 */
export function useAcao<TVars, TResult>(
  fn: (vars: TVars) => Promise<TResult>,
  {
    sucesso,
    invalidar = [],
    onSuccess,
    toastErro = true,
  }: {
    sucesso?: string | ((r: TResult) => string);
    invalidar?: QueryKey[];
    onSuccess?: (r: TResult, vars: TVars) => void;
    toastErro?: boolean;
  } = {},
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async (resultado, vars) => {
      await Promise.all(invalidar.map((queryKey) => qc.invalidateQueries({ queryKey })));
      if (sucesso) toast.success(typeof sucesso === "function" ? sucesso(resultado) : sucesso);
      onSuccess?.(resultado, vars);
    },
    onError: (erro) => {
      if (toastErro) toast.error(mensagemDeErro(erro));
    },
  });
}
