import { z } from "zod";
import type { CategoriaAlimento, Organizacao } from "@/api/types";
import { formatarDocumento } from "@/lib/format";
import { cnpjValido, textoObrigatorio } from "@/lib/validation";

/** RF06: nome, CNPJ, endereço, cidade, contato e categorias aceitas. */
export const orgSchema = z.object({
  nome: textoObrigatorio(150, "O nome da organização"),
  cnpj: z.string().trim().min(1, "Informe o CNPJ.").refine(cnpjValido, "Informe um CNPJ válido."),
  endereco: textoObrigatorio(300, "O endereço"),
  cidade: textoObrigatorio(100, "A cidade"),
  contato: textoObrigatorio(150, "O contato"),
  categoriasAceitas: z.array(z.string()).min(1, "Marque ao menos uma categoria de alimento."),
});
export type OrgDados = z.infer<typeof orgSchema>;
export const camposOrg = ["nome", "cnpj", "endereco", "cidade", "contato", "categoriasAceitas"] as const;

export const orgParaFormulario = (o?: Organizacao | null): OrgDados => ({
  nome: o?.nome ?? "",
  cnpj: o ? formatarDocumento(o.cnpj) : "",
  endereco: o?.endereco ?? "",
  cidade: o?.cidade ?? "",
  contato: o?.contato ?? "",
  categoriasAceitas: o?.categoriasAceitas ?? [],
});

export const formularioParaOrg = (d: OrgDados) => ({
  ...d,
  categoriasAceitas: d.categoriasAceitas as CategoriaAlimento[],
});
