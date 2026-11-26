import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { CategoriaAlimento, Doacao, DoacaoRequest, UnidadeMedida } from "@/api/types";
import { useAuth } from "@/auth/AuthContext";
import { Button } from "@/components/ui/Button";
import { Checkbox, FormAlert, Input, Select, Textarea } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { hojeISO, paraDatetimeLocal } from "@/lib/format";
import { aplicarErrosDaApi } from "@/lib/forms";
import { categorias, listaCategorias, listaUnidades, unidades } from "@/lib/labels";
import {
  camposDoacao,
  criarSchemaDoacao,
  doacaoParaFormulario,
  formularioParaRequest,
  type DoacaoForm,
} from "./donationSchema";

/**
 * Formulário de doação (RF12/RF18). Campos que dependem do tipo de doador:
 * - "Perecível" (RN03) aparece para todos;
 * - "Preparado em" e "Exposto em vitrine" (RN13) só para restaurantes.
 * Em "Apoiar campanha", categoria e unidade ficam travadas nas da campanha.
 */
export function DonationForm({
  doacao,
  travado,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  doacao?: Doacao | null;
  travado?: { categoria: CategoriaAlimento; unidade: UnidadeMedida };
  submitLabel: string;
  onSubmit: (dados: DoacaoRequest) => Promise<unknown>;
  onCancel?: () => void;
}) {
  const { usuario } = useAuth();
  const tipoDoador = usuario?.tipoDoador ?? null;
  const restaurante = tipoDoador === "Restaurante";
  const schema = useMemo(() => criarSchemaDoacao(tipoDoador), [tipoDoador]);
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<DoacaoForm>({
    resolver: zodResolver(schema),
    defaultValues: doacaoParaFormulario(doacao, travado),
  });
  const perecivel = useWatch({ control, name: "perecivel" });

  const enviar = handleSubmit(async (dados) => {
    setErroGeral(null);
    try {
      await onSubmit(formularioParaRequest(dados, tipoDoador));
    } catch (erro) {
      setErroGeral(aplicarErrosDaApi(erro, setError, camposDoacao));
    }
  });

  return (
    <form onSubmit={enviar} noValidate className="grid gap-6">
      <fieldset className="grid gap-4">
        <legend className="mb-3 flex items-center gap-2 text-lg font-extrabold">
          <span className="grid size-8 place-items-center rounded-lg bg-highlight text-sm">1</span> O que você vai doar
        </legend>
        <Textarea
          label="Descrição"
          placeholder="Ex.: arroz tipo 1 e feijão carioca em embalagens fechadas"
          help="Explique brevemente os alimentos e como estão embalados."
          rows={3}
          maxLength={500}
          error={errors.descricao?.message}
          {...register("descricao")}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          {travado ? (
            <Input label="Categoria" readOnly value={categorias[travado.categoria]} help="Definida pela campanha." />
          ) : (
            <Select label="Categoria" error={errors.categoria?.message} {...register("categoria")}>
              <option value="" disabled>
                Escolha…
              </option>
              {listaCategorias.map((c) => (
                <option key={c} value={c}>
                  {categorias[c]}
                </option>
              ))}
            </Select>
          )}
          <Input
            label="Quantidade"
            inputMode="decimal"
            placeholder="Ex.: 20"
            error={errors.quantidade?.message}
            {...register("quantidade")}
          />
          {travado ? (
            <Input label="Unidade" readOnly value={unidades[travado.unidade].longa} help="A campanha mede o progresso nesta unidade." />
          ) : (
            <Select label="Unidade" error={errors.unidade?.message} {...register("unidade")}>
              {listaUnidades.map((u) => (
                <option key={u} value={u}>
                  {unidades[u].longa}
                </option>
              ))}
            </Select>
          )}
        </div>
      </fieldset>

      <fieldset className="grid gap-4 border-t border-line pt-6">
        <legend className="mb-3 flex items-center gap-2 text-lg font-extrabold">
          <span className="grid size-8 place-items-center rounded-lg bg-highlight text-sm">2</span> Validade e conservação
        </legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Data de validade"
            type="date"
            min={hojeISO(perecivel ? 2 : 0)}
            help={perecivel ? "Perecível: precisa de ao menos 48 h de validade." : "Não é possível doar alimento vencido."}
            error={errors.dataValidade?.message}
            {...register("dataValidade")}
          />
          <Checkbox
            label="Alimento perecível"
            description="Frutas, verduras, laticínios, carnes ou refeições. Exige validade com 48 h de folga (RN03)."
            error={errors.perecivel?.message}
            className="self-end"
            {...register("perecivel")}
          />
        </div>

        <AnimatePresence initial={false}>
          {restaurante && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="grid gap-4 rounded-2xl border border-warning/25 bg-warning/6 p-4 sm:grid-cols-2 sm:p-5">
                <p className="flex items-start gap-2 text-sm font-bold text-[#6b4600] sm:col-span-2">
                  <Icon name="info" size={18} className="mt-0.5 shrink-0" />
                  Regra para restaurantes (RN13): apenas alimentos preparados há no máximo 1 dia, não vendidos e que ficaram
                  expostos em vitrine.
                </p>
                <Input
                  label="Preparado em"
                  type="datetime-local"
                  max={paraDatetimeLocal(new Date())}
                  error={errors.preparadoEm?.message}
                  {...register("preparadoEm")}
                />
                <Checkbox
                  label="Ficou exposto em vitrine e não foi vendido"
                  error={errors.expostoEmVitrine?.message}
                  className="self-end"
                  {...register("expostoEmVitrine")}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </fieldset>

      <fieldset className="grid gap-4 border-t border-line pt-6">
        <legend className="mb-3 flex items-center gap-2 text-lg font-extrabold">
          <span className="grid size-8 place-items-center rounded-lg bg-highlight text-sm">3</span> Onde buscar
        </legend>
        <Input
          label="Endereço de coleta"
          autoComplete="street-address"
          placeholder="Rua, número, complemento e bairro"
          help="Compartilhado apenas com a organização que receber a doação."
          error={errors.enderecoColeta?.message}
          {...register("enderecoColeta")}
        />
      </fieldset>

      {erroGeral && <FormAlert>{erroGeral}</FormAlert>}

      <div className="flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancelar
          </Button>
        )}
        <Button type="submit" size="lg" loading={isSubmitting} icon="arrow">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
