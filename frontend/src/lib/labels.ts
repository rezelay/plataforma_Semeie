import type {
  CategoriaAlimento,
  PerfilUsuario,
  StatusCampanha,
  StatusDoacao,
  StatusOrganizacao,
  TipoDoador,
  UnidadeMedida,
} from "@/api/types";

export const categorias: Record<CategoriaAlimento, string> = {
  Hortifruti: "Hortifrúti",
  Graos: "Grãos",
  Laticinios: "Laticínios",
  Carnes: "Carnes",
  Paes: "Pães",
  RefeicaoPronta: "Refeição pronta",
  Enlatados: "Enlatados",
  Bebidas: "Bebidas",
  CestaBasica: "Cesta básica",
  Outros: "Outros",
};
export const listaCategorias = Object.keys(categorias) as CategoriaAlimento[];

export const unidades: Record<UnidadeMedida, { curta: string; longa: string }> = {
  Kg: { curta: "kg", longa: "quilos" },
  Unidades: { curta: "un.", longa: "unidades" },
  Cestas: { curta: "cestas", longa: "cestas" },
};
export const listaUnidades = Object.keys(unidades) as UnidadeMedida[];

export const tiposDoador: Record<TipoDoador, { titulo: string; descricao: string; documento: "CPF" | "CNPJ" }> = {
  PessoaFisica: { titulo: "Pessoa física", descricao: "Doe o que sobrou em casa", documento: "CPF" },
  Empresa: { titulo: "Empresa", descricao: "Mercados, sacolões, indústrias", documento: "CNPJ" },
  Restaurante: { titulo: "Restaurante", descricao: "Refeições preparadas do dia", documento: "CNPJ" },
};

export const perfis: Record<PerfilUsuario, string> = {
  Doador: "Doador",
  Organizacao: "Organização",
  Administrador: "Administrador",
};

export type Tom = "success" | "error" | "warning" | "neutral" | "info" | "highlight";

export const statusDoacao: Record<StatusDoacao, { rotulo: string; tom: Tom }> = {
  Cadastrada: { rotulo: "Cadastrada", tom: "neutral" },
  Aceita: { rotulo: "Aceita", tom: "info" },
  ColetaAgendada: { rotulo: "Coleta agendada", tom: "warning" },
  Coletada: { rotulo: "Coletada", tom: "highlight" },
  Entregue: { rotulo: "Entregue", tom: "success" },
  Cancelada: { rotulo: "Cancelada", tom: "error" },
};
export const listaStatusDoacao = Object.keys(statusDoacao) as StatusDoacao[];

export const statusOrganizacao: Record<StatusOrganizacao, { rotulo: string; tom: Tom }> = {
  Pendente: { rotulo: "Em análise", tom: "warning" },
  Verificada: { rotulo: "Verificada", tom: "success" },
  Reprovada: { rotulo: "Reprovada", tom: "error" },
  Desativada: { rotulo: "Desativada", tom: "neutral" },
};

export const statusCampanha: Record<StatusCampanha, { rotulo: string; tom: Tom }> = {
  Ativa: { rotulo: "Ativa", tom: "success" },
  Encerrada: { rotulo: "Encerrada", tom: "neutral" },
  Cancelada: { rotulo: "Cancelada", tom: "error" },
};
