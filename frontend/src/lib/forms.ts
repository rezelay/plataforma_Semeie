import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { ApiError, mensagemDeErro } from "@/api/client";

/**
 * Distribui os erros da API ("erros": [{ campo, mensagem }]) pelos campos do formulário.
 * Devolve a mensagem geral para exibir no topo quando algum erro não tem campo correspondente
 * (ex.: 409 de regra de negócio), ou null se todos foram ligados a campos.
 */
export function aplicarErrosDaApi<T extends FieldValues>(
  erro: unknown,
  setError: UseFormSetError<T>,
  camposConhecidos: readonly string[],
): string | null {
  if (!(erro instanceof ApiError)) return mensagemDeErro(erro);

  let semCampo = erro.erros.length === 0;
  let primeiro = true;
  for (const { campo, mensagem } of erro.erros) {
    if (camposConhecidos.includes(campo)) {
      setError(campo as Path<T>, { type: "server", message: mensagem }, { shouldFocus: primeiro });
      primeiro = false;
    } else {
      semCampo = true;
    }
  }
  return semCampo ? erro.message : null;
}

export const cn = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(" ");
