import { z } from "zod";
import type { CategoriaAlimento, Doacao, DoacaoRequest, TipoDoador, UnidadeMedida } from "@/api/types";
import { comFusoLocal, hojeISO, paraDatetimeLocal } from "@/lib/format";
import { listaCategorias, listaUnidades } from "@/lib/labels";
import { paraNumero, textoObrigatorio } from "@/lib/validation";

const HORA = 3_600_000;
const fimDoDia = (iso: string) => new Date(`${iso}T23:59:59.999`).getTime();

/**
 * Validação no navegador com as mesmas regras do domínio (a API valida de novo — RNF05):
 * RN02 validade não vencida · RN03 perecível com 48 h de folga · RN04 quantidade > 0 ·
 * RN13 restaurante informa preparo (até 1 dia) e confirma vitrine.
 */
export function criarSchemaDoacao(tipoDoador: TipoDoador | null) {
  return z
    .object({
      descricao: textoObrigatorio(500, "A descrição"),
      categoria: z.enum(listaCategorias as [CategoriaAlimento, ...CategoriaAlimento[]], { message: "Escolha a categoria." }),
      quantidade: z
        .string()
        .trim()
        .min(1, "Informe a quantidade.")
        .refine((v) => paraNumero(v) > 0, "RN04: a quantidade deve ser maior que zero."),
      unidade: z.enum(listaUnidades as [UnidadeMedida, ...UnidadeMedida[]], { message: "Escolha a unidade." }),
      dataValidade: z.string().min(1, "Informe a data de validade."),
      perecivel: z.boolean(),
      preparadoEm: z.string(),
      expostoEmVitrine: z.boolean(),
      enderecoColeta: textoObrigatorio(300, "O endereço de coleta"),
    })
    .superRefine((d, ctx) => {
      if (d.dataValidade) {
        if (d.dataValidade < hojeISO()) {
          ctx.addIssue({ code: "custom", path: ["dataValidade"], message: "RN02: a validade já passou." });
        } else if (d.perecivel && fimDoDia(d.dataValidade) < Date.now() + 48 * HORA) {
          ctx.addIssue({
            code: "custom",
            path: ["dataValidade"],
            message: "RN03: alimento perecível precisa de validade que permita a coleta em até 48 horas.",
          });
        }
      }
      if (tipoDoador === "Restaurante") {
        if (!d.preparadoEm) {
          ctx.addIssue({ code: "custom", path: ["preparadoEm"], message: "RN13: informe quando o alimento foi preparado." });
        } else {
          const preparo = new Date(d.preparadoEm).getTime();
          if (preparo > Date.now())
            ctx.addIssue({ code: "custom", path: ["preparadoEm"], message: "O preparo não pode estar no futuro." });
          else if (Date.now() - preparo > 24 * HORA)
            ctx.addIssue({
              code: "custom",
              path: ["preparadoEm"],
              message: "RN13: só é possível doar alimentos preparados há no máximo 1 dia.",
            });
        }
        if (!d.expostoEmVitrine)
          ctx.addIssue({
            code: "custom",
            path: ["expostoEmVitrine"],
            message: "RN13: restaurantes só doam alimentos não vendidos que ficaram expostos em vitrine.",
          });
      }
    });
}

export type DoacaoForm = z.infer<ReturnType<typeof criarSchemaDoacao>>;
export const camposDoacao = [
  "descricao",
  "categoria",
  "quantidade",
  "unidade",
  "dataValidade",
  "perecivel",
  "preparadoEm",
  "expostoEmVitrine",
  "enderecoColeta",
] as const;

export function doacaoParaFormulario(d?: Doacao | null, padrao?: Partial<DoacaoForm>): DoacaoForm {
  return {
    descricao: d?.descricao ?? "",
    categoria: d?.categoria ?? padrao?.categoria ?? ("" as CategoriaAlimento),
    quantidade: d ? String(d.quantidade).replace(".", ",") : "",
    unidade: d?.unidade ?? padrao?.unidade ?? "Kg",
    dataValidade: d?.dataValidade ?? "",
    perecivel: d?.perecivel ?? false,
    preparadoEm: d?.preparadoEm ? paraDatetimeLocal(new Date(d.preparadoEm)) : "",
    expostoEmVitrine: d?.expostoEmVitrine ?? false,
    enderecoColeta: d?.enderecoColeta ?? "",
  };
}

export function formularioParaRequest(f: DoacaoForm, tipoDoador: TipoDoador | null): DoacaoRequest {
  const restaurante = tipoDoador === "Restaurante";
  return {
    descricao: f.descricao.trim(),
    categoria: f.categoria,
    quantidade: paraNumero(f.quantidade),
    unidade: f.unidade,
    dataValidade: f.dataValidade,
    perecivel: f.perecivel,
    preparadoEm: restaurante && f.preparadoEm ? comFusoLocal(f.preparadoEm) : null,
    expostoEmVitrine: restaurante ? f.expostoEmVitrine : false,
    enderecoColeta: f.enderecoColeta.trim(),
  };
}
