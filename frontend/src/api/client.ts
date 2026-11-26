import type { ErroCampo, LoginResponse, RespostaErro } from "./types";

const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:8080").replace(/\/+$/, "");
const CHAVE_SESSAO = "semeie.sessao";

/** Erro devolvido pela API no formato padrão (RNF09), ou falha de rede. */
export class ApiError extends Error {
  readonly status: number;
  readonly codigo: string;
  readonly erros: ErroCampo[];

  constructor(resposta: RespostaErro) {
    super(resposta.mensagem);
    this.name = "ApiError";
    this.status = resposta.status;
    this.codigo = resposta.codigo;
    this.erros = resposta.erros ?? [];
  }
}

// ---------- Sessão (token JWT) ----------

export type Sessao = LoginResponse;

export function lerSessao(): Sessao | null {
  try {
    const bruto = localStorage.getItem(CHAVE_SESSAO);
    if (!bruto) return null;
    const sessao = JSON.parse(bruto) as Sessao;
    if (!sessao.token || new Date(sessao.expiraEm).getTime() <= Date.now()) {
      localStorage.removeItem(CHAVE_SESSAO);
      return null;
    }
    return sessao;
  } catch {
    return null;
  }
}

export function salvarSessao(sessao: Sessao | null) {
  try {
    if (sessao) localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
    else localStorage.removeItem(CHAVE_SESSAO);
  } catch {
    // Armazenamento indisponível (modo privado): a sessão dura só enquanto a aba estiver aberta.
  }
}

type OuvinteNaoAutenticado = () => void;
let ouvinteNaoAutenticado: OuvinteNaoAutenticado | null = null;

/** Registrado pelo AuthProvider: ao receber 401 com token, encerra a sessão e volta ao login. */
export function aoPerderAutenticacao(ouvinte: OuvinteNaoAutenticado | null) {
  ouvinteNaoAutenticado = ouvinte;
}

// ---------- Requisições ----------

type Query = Record<string, string | number | boolean | null | undefined>;

interface Opcoes {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Query;
  signal?: AbortSignal;
}

function montarUrl(caminho: string, query?: Query) {
  const url = new URL(`${API_URL}${caminho}`);
  if (query) {
    for (const [chave, valor] of Object.entries(query)) {
      if (valor !== undefined && valor !== null && valor !== "") url.searchParams.set(chave, String(valor));
    }
  }
  return url.toString();
}

export async function api<T>(caminho: string, { method = "GET", body, query, signal }: Opcoes = {}): Promise<T> {
  const sessao = lerSessao();
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (sessao) headers.Authorization = `Bearer ${sessao.token}`;

  let resposta: Response;
  try {
    resposta = await fetch(montarUrl(caminho, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (erro) {
    if ((erro as Error).name === "AbortError") throw erro;
    throw new ApiError({
      status: 0,
      codigo: "SEM_CONEXAO",
      mensagem: "Não foi possível falar com o servidor. Verifique sua conexão e se a API está no ar.",
    });
  }

  if (resposta.status === 204) return undefined as T;

  const texto = await resposta.text();
  const dados = texto ? safeJson(texto) : undefined;

  if (!resposta.ok) {
    // 401 com token enviado = sessão expirada ou inválida. No login (sem token) é só credencial errada.
    if (resposta.status === 401 && sessao) {
      salvarSessao(null);
      ouvinteNaoAutenticado?.();
    }
    const erro = (dados as RespostaErro | undefined) ?? {
      status: resposta.status,
      codigo: "ERRO",
      mensagem: "Não foi possível concluir a operação.",
    };
    throw new ApiError({ ...erro, status: resposta.status });
  }

  return dados as T;
}

function safeJson(texto: string): unknown {
  try {
    return JSON.parse(texto);
  } catch {
    return undefined;
  }
}

/** Mensagem amigável para qualquer erro (toast ou alerta). */
export function mensagemDeErro(erro: unknown): string {
  if (erro instanceof Error) return erro.message;
  return "Algo deu errado. Tente novamente.";
}
