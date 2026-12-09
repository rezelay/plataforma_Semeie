import type { ErroCampo, LoginResponse, RespostaErro } from "./types";

const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:8080").replace(/\/+$/, "");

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
//
// O JWT (curto) vive só em memória: não vai para localStorage/sessionStorage, então um script malicioso na
// página não consegue lê-lo. A sessão longa fica em um cookie HttpOnly que o navegador envia sozinho (credentials:
// "include") e que o JavaScript não enxerga. Ao abrir ou recarregar o site, `renovarSessao` recupera o JWT.

export type Sessao = LoginResponse;

let sessaoAtual: Sessao | null = null;
let renovacaoEmAndamento: Promise<Sessao | null> | null = null;
let ouvinteRenovacao: ((sessao: Sessao) => void) | null = null;

export function lerSessao(): Sessao | null {
  return sessaoAtual;
}

export function salvarSessao(sessao: Sessao | null) {
  sessaoAtual = sessao;
}

/** Registrado pelo AuthProvider: avisa quando o JWT é renovado, para reagendar a próxima renovação. */
export function aoRenovarSessao(ouvinte: ((sessao: Sessao) => void) | null) {
  ouvinteRenovacao = ouvinte;
}

/**
 * Troca o cookie de atualização por um novo JWT. Devolve null se não houver sessão (sem cookie, revogada,
 * expirada ou conta desativada). Chamadas simultâneas compartilham a mesma requisição.
 */
export function renovarSessao(): Promise<Sessao | null> {
  renovacaoEmAndamento ??= fetch(`${API_URL}/api/auth/atualizar`, {
    method: "POST",
    headers: { Accept: "application/json" },
    credentials: "include",
  })
    .then(async (resposta) => {
      if (!resposta.ok) return null;
      const sessao = (await resposta.json()) as Sessao;
      sessaoAtual = sessao;
      ouvinteRenovacao?.(sessao);
      return sessao;
    })
    .catch(() => null)
    .finally(() => {
      renovacaoEmAndamento = null;
    });
  return renovacaoEmAndamento;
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
  /** Chamadas de autenticação (login, sair) não tentam renovar a sessão ao receber 401. */
  semRenovar?: boolean;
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

async function enviar(caminho: string, { method = "GET", body, query, signal }: Opcoes, token?: string) {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    return await fetch(montarUrl(caminho, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
      // Envia e recebe o cookie HttpOnly de atualização (a API libera a origem do front-end com credenciais).
      credentials: "include",
    });
  } catch (erro) {
    if ((erro as Error).name === "AbortError") throw erro;
    throw new ApiError({
      status: 0,
      codigo: "SEM_CONEXAO",
      mensagem: "Não foi possível falar com o servidor. Verifique sua conexão e se a API está no ar.",
    });
  }
}

export async function api<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
  let sessao = lerSessao();
  let resposta = await enviar(caminho, opcoes, sessao?.token);

  // O JWT é curto. Se venceu, troca o cookie de atualização por um novo e repete a chamada uma vez.
  if (resposta.status === 401 && sessao && !opcoes.semRenovar) {
    const renovada = await renovarSessao();
    if (renovada) {
      sessao = renovada;
      resposta = await enviar(caminho, opcoes, renovada.token);
    }
  }

  if (resposta.status === 204) return undefined as T;

  const texto = await resposta.text();
  const dados = texto ? safeJson(texto) : undefined;

  if (!resposta.ok) {
    // 401 com token enviado e sem como renovar = sessão encerrada (logout, conta desativada, expirou).
    // No login (sem token) é só credencial errada.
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
