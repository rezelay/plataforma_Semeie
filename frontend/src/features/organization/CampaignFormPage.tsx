import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { z } from "zod";
import { campanhasApi } from "@/api/endpoints";
import { chaves, useCampanha, useMinhaOrganizacao } from "@/api/queries";
import type { Campanha, CategoriaAlimento, UnidadeMedida } from "@/api/types";
import { PageHeader } from "@/components/layout/Brand";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FormAlert, Input, Select, Textarea } from "@/components/ui/Field";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/States";
import { hojeISO } from "@/lib/format";
import { aplicarErrosDaApi } from "@/lib/forms";
import { categorias, listaCategorias, listaUnidades, unidades } from "@/lib/labels";
import { useTitle } from "@/lib/useTitle";
import { numeroPositivo, paraNumero, textoObrigatorio } from "@/lib/validation";

const schema = z.object({
  titulo: textoObrigatorio(150, "O título"),
  descricao: textoObrigatorio(1000, "A descrição"),
  categoria: z.enum(listaCategorias as [CategoriaAlimento, ...CategoriaAlimento[]], { message: "Escolha a categoria." }),
  meta: numeroPositivo("RN04: a meta deve ser maior que zero."),
  unidade: z.enum(listaUnidades as [UnidadeMedida, ...UnidadeMedida[]]),
  cidade: textoObrigatorio(100, "A cidade"),
  dataTermino: z
    .string()
    .min(1, "Informe a data de término.")
    .refine((v) => v >= hojeISO(), "A data de término não pode estar no passado."),
});
type Dados = z.infer<typeof schema>;
const campos = ["titulo", "descricao", "categoria", "meta", "unidade", "cidade", "dataTermino"] as const;

const paraFormulario = (c?: Campanha, cidade = ""): Dados => ({
  titulo: c?.titulo ?? "",
  descricao: c?.descricao ?? "",
  categoria: c?.categoria ?? ("" as CategoriaAlimento),
  meta: c ? String(c.meta).replace(".", ",") : "",
  unidade: c?.unidade ?? "Kg",
  cidade: c?.cidade ?? cidade,
  dataTermino: c?.dataTermino ?? "",
});

/** RF21 (criar) e RF22 (editar campanha ativa). */
export function CampaignFormPage() {
  const { id } = useParams();
  const editando = !!id;
  useTitle(editando ? "Editar campanha" : "Nova campanha");
  const navigate = useNavigate();
  const qc = useQueryClient();
  const org = useMinhaOrganizacao();
  const campanha = useCampanha(id);
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  const form = useForm<Dados>({ resolver: zodResolver(schema), defaultValues: paraFormulario() });
  const {
    register,
    formState: { errors, isSubmitting },
  } = form;

  useEffect(() => {
    if (campanha.data) form.reset(paraFormulario(campanha.data));
    else if (!editando && org.data) form.reset(paraFormulario(undefined, org.data.cidade));
  }, [campanha.data, org.data, editando, form]);

  const enviar = form.handleSubmit(async (d) => {
    setErroGeral(null);
    const corpo = { ...d, meta: paraNumero(d.meta) };
    try {
      const salva = editando ? await campanhasApi.atualizar(id!, corpo) : await campanhasApi.criar(corpo);
      await qc.invalidateQueries({ queryKey: chaves.campanhas });
      toast.success(
        editando
          ? salva.status === "Encerrada"
            ? "Campanha atualizada — a meta já foi atingida, então ela foi encerrada (RN11)."
            : "Campanha atualizada."
          : "Campanha publicada! Ela já aparece para os doadores.",
      );
      navigate("/organizacao/campanhas");
    } catch (e) {
      setErroGeral(aplicarErrosDaApi(e, form.setError, campos));
    }
  });

  const carregando = org.isPending || (editando && campanha.isPending);
  const naoVerificada = org.data && org.data.status !== "Verificada";
  const naoEditavel = editando && campanha.data && campanha.data.status !== "Ativa";

  return (
    <>
      <PageHeader
        eyebrow={editando ? "Editar campanha" : "Nova campanha"}
        back={{ to: "/organizacao/campanhas", label: "Minhas campanhas" }}
        title={
          <>
            Mobilize sua <em>cidade.</em>
          </>
        }
        description="Defina uma meta clara e conte por que ela importa. O progresso sobe a cada doação entregue."
      />
      <Card className="max-w-[860px] sm:p-8">
        {carregando ? (
          <ListSkeleton linhas={3} />
        ) : campanha.isError ? (
          <ErrorState error={campanha.error} />
        ) : naoVerificada ? (
          <EmptyState
            icon="lock"
            title="Disponível após a verificação"
            description="Somente organizações verificadas criam e editam campanhas (RN01)."
            action={<ButtonLink to="/organizacao">Ver situação do cadastro</ButtonLink>}
          />
        ) : naoEditavel ? (
          <EmptyState icon="lock" title="Esta campanha não pode ser editada" description="Somente campanhas ativas podem ser alteradas." />
        ) : (
          <form onSubmit={enviar} noValidate className="grid gap-5">
            <Input label="Título" placeholder="Ex.: Cestas de Natal 2026" maxLength={150} error={errors.titulo?.message} {...register("titulo")} />
            <Textarea
              label="Descrição"
              rows={5}
              maxLength={1000}
              placeholder="Conte o impacto esperado e quem será beneficiado."
              error={errors.descricao?.message}
              {...register("descricao")}
            />
            <div className="grid gap-4 sm:grid-cols-3">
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
              <Input label="Meta" inputMode="decimal" placeholder="Ex.: 100" error={errors.meta?.message} {...register("meta")} />
              <Select
                label="Unidade"
                help="Doações precisam usar esta unidade."
                error={errors.unidade?.message}
                {...register("unidade")}
              >
                {listaUnidades.map((u) => (
                  <option key={u} value={u}>
                    {unidades[u].longa}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Cidade" error={errors.cidade?.message} {...register("cidade")} />
              <Input
                label="Data de término"
                type="date"
                min={hojeISO()}
                help="A campanha encerra nesta data ou ao atingir 100% da meta (RN11)."
                error={errors.dataTermino?.message}
                {...register("dataTermino")}
              />
            </div>
            {erroGeral && <FormAlert>{erroGeral}</FormAlert>}
            <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
              <ButtonLink to="/organizacao/campanhas" variant="secondary">
                Cancelar
              </ButtonLink>
              <Button type="submit" size="lg" loading={isSubmitting} icon="arrow">
                {editando ? "Salvar alterações" : "Publicar campanha"}
              </Button>
            </div>
          </form>
        )}
      </Card>
    </>
  );
}
