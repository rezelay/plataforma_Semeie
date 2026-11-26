// Tipos espelhando os DTOs da API (src/Semeie.Application/Dtos). Enums trafegam como texto.

export type PerfilUsuario = "Doador" | "Organizacao" | "Administrador";
export type TipoDoador = "PessoaFisica" | "Empresa" | "Restaurante";
export type StatusDoacao = "Cadastrada" | "Aceita" | "ColetaAgendada" | "Coletada" | "Entregue" | "Cancelada";
export type StatusOrganizacao = "Pendente" | "Verificada" | "Reprovada" | "Desativada";
export type StatusCampanha = "Ativa" | "Encerrada" | "Cancelada";
export type UnidadeMedida = "Kg" | "Unidades" | "Cestas";
export type CategoriaAlimento =
  | "Hortifruti"
  | "Graos"
  | "Laticinios"
  | "Carnes"
  | "Paes"
  | "RefeicaoPronta"
  | "Enlatados"
  | "Bebidas"
  | "CestaBasica"
  | "Outros";

export interface Pagina<T> {
  itens: T[];
  pagina: number;
  tamanhoPagina: number;
  totalItens: number;
  totalPaginas: number;
}

export interface ConsultaPaginada {
  pagina?: number;
  tamanhoPagina?: number;
}

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  documento: string;
  cidade: string;
  perfil: PerfilUsuario;
  tipoDoador: TipoDoador | null;
  ativo: boolean;
  criadoEm: string;
}

export interface LoginResponse {
  token: string;
  expiraEm: string;
  usuario: Usuario;
}

export interface CadastroUsuarioRequest {
  nome: string;
  email: string;
  senha: string;
  documento: string;
  cidade: string;
  perfil: Exclude<PerfilUsuario, "Administrador">;
  tipoDoador?: TipoDoador | null;
}

export interface AtualizarUsuarioRequest {
  nome: string;
  email: string;
  cidade: string;
}

export interface AlterarSenhaRequest {
  senhaAtual: string;
  novaSenha: string;
}

export interface Organizacao {
  id: string;
  nome: string;
  cnpj: string;
  endereco: string;
  cidade: string;
  contato: string;
  categoriasAceitas: CategoriaAlimento[];
  status: StatusOrganizacao;
  motivoReprovacao: string | null;
  criadoEm: string;
  analisadaEm: string | null;
}

export interface OrganizacaoRequest {
  nome: string;
  cnpj: string;
  endereco: string;
  cidade: string;
  contato: string;
  categoriasAceitas: CategoriaAlimento[];
}

export interface Doacao {
  id: string;
  doadorId: string;
  organizacaoId: string | null;
  campanhaId: string | null;
  descricao: string;
  categoria: CategoriaAlimento;
  quantidade: number;
  unidade: UnidadeMedida;
  dataValidade: string;
  perecivel: boolean;
  preparadoEm: string | null;
  expostoEmVitrine: boolean;
  enderecoColeta: string;
  status: StatusDoacao;
  direcionadaEm: string | null;
  prazoRespostaAte: string | null;
  coletaAgendadaPara: string | null;
  entregueEm: string | null;
  motivoRecusa: string | null;
  motivoCancelamento: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface DoacaoRequest {
  descricao: string;
  categoria: CategoriaAlimento;
  quantidade: number;
  unidade: UnidadeMedida;
  dataValidade: string;
  perecivel: boolean;
  preparadoEm: string | null;
  expostoEmVitrine: boolean;
  enderecoColeta: string;
}

export interface Campanha {
  id: string;
  organizacaoId: string;
  organizacaoNome: string | null;
  titulo: string;
  descricao: string;
  categoria: CategoriaAlimento;
  meta: number;
  unidade: UnidadeMedida;
  cidade: string;
  dataTermino: string;
  status: StatusCampanha;
  quantidadeArrecadada: number;
  percentualAtingido: number;
  motivoCancelamento: string | null;
  criadoEm: string;
}

export interface CampanhaRequest {
  titulo: string;
  descricao: string;
  categoria: CategoriaAlimento;
  meta: number;
  unidade: UnidadeMedida;
  cidade: string;
  dataTermino: string;
}

export interface Notificacao {
  id: string;
  doacaoId: string | null;
  mensagem: string;
  lida: boolean;
  criadoEm: string;
}

export interface Impacto {
  doacoesEntregues: number;
  quantidadeDoada: { unidade: UnidadeMedida; quantidade: number }[];
  organizacoesVerificadas: number;
  organizacoesAtendidas: number;
  cidadesAlcancadas: number;
}

export interface ErroCampo {
  campo: string;
  mensagem: string;
}

export interface RespostaErro {
  status: number;
  codigo: string;
  mensagem: string;
  erros?: ErroCampo[] | null;
}
