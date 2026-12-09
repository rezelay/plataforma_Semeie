import { api } from "./client";
import type {
  AlterarSenhaRequest,
  AtualizarUsuarioRequest,
  CadastroUsuarioRequest,
  Campanha,
  CampanhaRequest,
  CategoriaAlimento,
  ConsultaPaginada,
  Doacao,
  DoacaoRequest,
  Impacto,
  LoginResponse,
  Notificacao,
  Organizacao,
  OrganizacaoRequest,
  Pagina,
  PerfilUsuario,
  StatusCampanha,
  StatusDoacao,
  StatusOrganizacao,
  Usuario,
} from "./types";

/** Uma função por rota da API (ver README do back-end). */

export const authApi = {
  login: (email: string, senha: string) =>
    api<LoginResponse>("/api/auth/login", { method: "POST", body: { email, senha }, semRenovar: true }),
  /** Revoga o token de atualização no servidor e apaga o cookie. */
  sair: () => api<void>("/api/auth/sair", { method: "POST", semRenovar: true }),
  cadastrar: (dados: CadastroUsuarioRequest) =>
    api<Usuario>("/api/auth/cadastro", { method: "POST", body: dados }),
};

export const contaApi = {
  obter: () => api<Usuario>("/api/usuarios/me"),
  atualizar: (dados: AtualizarUsuarioRequest) => api<Usuario>("/api/usuarios/me", { method: "PUT", body: dados }),
  alterarSenha: (dados: AlterarSenhaRequest) => api<void>("/api/usuarios/me/senha", { method: "PUT", body: dados }),
  desativar: () => api<void>("/api/usuarios/me", { method: "DELETE" }),
};

export const impactoApi = {
  obter: () => api<Impacto>("/api/impacto"),
};

export const campanhasApi = {
  listarAtivas: (q: ConsultaPaginada & { categoria?: CategoriaAlimento; cidade?: string }) =>
    api<Pagina<Campanha>>("/api/campanhas", { query: { ...q } }),
  obter: (id: string) => api<Campanha>(`/api/campanhas/${id}`),
  minhas: (q: ConsultaPaginada & { status?: StatusCampanha }) =>
    api<Pagina<Campanha>>("/api/campanhas/minhas", { query: { ...q } }),
  criar: (dados: CampanhaRequest) => api<Campanha>("/api/campanhas", { method: "POST", body: dados }),
  atualizar: (id: string, dados: CampanhaRequest) =>
    api<Campanha>(`/api/campanhas/${id}`, { method: "PUT", body: dados }),
  encerrar: (id: string) => api<Campanha>(`/api/campanhas/${id}/encerramento`, { method: "POST" }),
};

export const organizacoesApi = {
  listarVerificadas: (q: ConsultaPaginada & { cidade?: string; categoria?: CategoriaAlimento }) =>
    api<Pagina<Organizacao>>("/api/organizacoes", { query: { ...q } }),
  obter: (id: string) => api<Organizacao>(`/api/organizacoes/${id}`),
  minha: () => api<Organizacao>("/api/organizacoes/minha"),
  solicitar: (dados: OrganizacaoRequest) => api<Organizacao>("/api/organizacoes", { method: "POST", body: dados }),
  atualizarMinha: (dados: OrganizacaoRequest) =>
    api<Organizacao>("/api/organizacoes/minha", { method: "PUT", body: dados }),
};

export const doacoesApi = {
  cadastrar: (dados: DoacaoRequest) => api<Doacao>("/api/doacoes", { method: "POST", body: dados }),
  editar: (id: string, dados: DoacaoRequest) => api<Doacao>(`/api/doacoes/${id}`, { method: "PUT", body: dados }),
  minhas: (q: ConsultaPaginada & { status?: StatusDoacao }) =>
    api<Pagina<Doacao>>("/api/doacoes/minhas", { query: { ...q } }),
  recebidas: (q: ConsultaPaginada & { status?: StatusDoacao }) =>
    api<Pagina<Doacao>>("/api/doacoes/recebidas", { query: { ...q } }),
  obter: (id: string) => api<Doacao>(`/api/doacoes/${id}`),
  destinosSugeridos: (id: string, q: ConsultaPaginada = {}) =>
    api<Pagina<Organizacao>>(`/api/doacoes/${id}/destinos-sugeridos`, { query: { ...q } }),
  direcionar: (id: string, organizacaoId: string) =>
    api<Doacao>(`/api/doacoes/${id}/direcionamento`, { method: "POST", body: { organizacaoId } }),
  vincularCampanha: (id: string, campanhaId: string) =>
    api<Doacao>(`/api/doacoes/${id}/vinculo-campanha`, { method: "POST", body: { campanhaId } }),
  aceitar: (id: string) => api<Doacao>(`/api/doacoes/${id}/aceite`, { method: "POST" }),
  recusar: (id: string, motivo: string) =>
    api<Doacao>(`/api/doacoes/${id}/recusa`, { method: "POST", body: { motivo } }),
  agendar: (id: string, dataHoraColeta: string) =>
    api<Doacao>(`/api/doacoes/${id}/agendamento`, { method: "POST", body: { dataHoraColeta } }),
  registrarColeta: (id: string) => api<Doacao>(`/api/doacoes/${id}/coleta`, { method: "POST" }),
  confirmarEntrega: (id: string) => api<Doacao>(`/api/doacoes/${id}/entrega`, { method: "POST" }),
  cancelar: (id: string, motivo?: string) =>
    api<Doacao>(`/api/doacoes/${id}/cancelamento`, { method: "POST", body: { motivo: motivo || null } }),
};

export const notificacoesApi = {
  listar: (q: ConsultaPaginada & { apenasNaoLidas?: boolean }) =>
    api<Pagina<Notificacao>>("/api/notificacoes", { query: { ...q } }),
  marcarComoLida: (id: string) => api<void>(`/api/notificacoes/${id}/lida`, { method: "PATCH" }),
};

export const adminApi = {
  usuarios: (q: ConsultaPaginada & { perfil?: PerfilUsuario; ativo?: boolean }) =>
    api<Pagina<Usuario>>("/api/admin/usuarios", { query: { ...q } }),
  desativarUsuario: (id: string) => api<void>(`/api/admin/usuarios/${id}`, { method: "DELETE" }),
  organizacoes: (q: ConsultaPaginada & { status?: StatusOrganizacao; cidade?: string }) =>
    api<Pagina<Organizacao>>("/api/admin/organizacoes", { query: { ...q } }),
  aprovar: (id: string) => api<Organizacao>(`/api/admin/organizacoes/${id}/aprovacao`, { method: "POST" }),
  reprovar: (id: string, motivo: string) =>
    api<Organizacao>(`/api/admin/organizacoes/${id}/reprovacao`, { method: "POST", body: { motivo } }),
  desativarOrganizacao: (id: string) => api<void>(`/api/admin/organizacoes/${id}`, { method: "DELETE" }),
  doacoes: (q: ConsultaPaginada & { status?: StatusDoacao }) =>
    api<Pagina<Doacao>>("/api/admin/doacoes", { query: { ...q } }),
  campanhas: (q: ConsultaPaginada & { status?: StatusCampanha }) =>
    api<Pagina<Campanha>>("/api/admin/campanhas", { query: { ...q } }),
  cancelarCampanha: (id: string, motivo: string) =>
    api<Campanha>(`/api/admin/campanhas/${id}/cancelamento`, { method: "POST", body: { motivo } }),
};
