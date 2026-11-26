import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { ApiError } from "@/api/client";
import { organizacoesApi } from "@/api/endpoints";
import { chaves, useMinhaOrganizacao } from "@/api/queries";
import { PageHeader } from "@/components/layout/Brand";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FormAlert } from "@/components/ui/Field";
import { ErrorState, ListSkeleton } from "@/components/ui/States";
import { aplicarErrosDaApi } from "@/lib/forms";
import { useTitle } from "@/lib/useTitle";
import { OrgFormFields } from "./OrgFormFields";
import { OrgStatusCard } from "./OrgStatusCard";
import { camposOrg, formularioParaOrg, orgParaFormulario, orgSchema, type OrgDados } from "./orgForm";

/** RF06 (solicitar cadastro) e RF09 (atualizar; reprovada corrige e reenvia para análise). */
export function OrgRegistrationPage() {
  useTitle("Dados da organização");
  const org = useMinhaOrganizacao();
  const semOrganizacao = org.error instanceof ApiError && org.error.status === 404;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const form = useForm<OrgDados>({ resolver: zodResolver(orgSchema), defaultValues: orgParaFormulario() });

  useEffect(() => {
    if (org.data) form.reset(orgParaFormulario(org.data));
  }, [org.data, form]);

  const status = org.data?.status;
  const desativada = status === "Desativada";

  const enviar = form.handleSubmit(async (d) => {
    setErroGeral(null);
    try {
      const salva = org.data
        ? await organizacoesApi.atualizarMinha(formularioParaOrg(d))
        : await organizacoesApi.solicitar(formularioParaOrg(d));
      await qc.invalidateQueries({ queryKey: chaves.organizacoes });
      if (!org.data) toast.success("Cadastro enviado para verificação!");
      else if (status === "Reprovada") toast.success("Dados corrigidos e reenviados para análise.");
      else toast.success("Dados da organização atualizados.");
      if (!org.data || status === "Reprovada") navigate("/organizacao");
      else form.reset(orgParaFormulario(salva));
    } catch (e) {
      setErroGeral(aplicarErrosDaApi(e, form.setError, camposOrg));
    }
  });

  const rotuloBotao = !org.data
    ? "Enviar para verificação"
    : status === "Reprovada"
      ? "Corrigir e reenviar para análise"
      : "Salvar alterações";

  return (
    <>
      <PageHeader
        eyebrow="Cadastro institucional"
        title={
          org.data ? (
            <>
              Dados da <em>organização.</em>
            </>
          ) : (
            <>
              Cadastre sua <em>organização.</em>
            </>
          )
        }
        description="A administração confere estes dados antes de liberar o recebimento de doações e a criação de campanhas."
      />
      {org.isPending ? (
        <ListSkeleton linhas={3} />
      ) : org.isError && !semOrganizacao ? (
        <ErrorState error={org.error} onRetry={() => org.refetch()} />
      ) : (
        <div className="grid gap-6">
          {org.data && <OrgStatusCard organizacao={org.data} />}
          <Card className="max-w-[860px] sm:p-8">
            <form onSubmit={enviar} noValidate className="grid gap-6">
              <OrgFormFields form={form} disabled={desativada} />
              {status === "Verificada" && (
                <FormAlert tom="info">Alterar os dados não muda o status: a organização continua verificada.</FormAlert>
              )}
              {erroGeral && <FormAlert>{erroGeral}</FormAlert>}
              {!desativada && (
                <Button
                  type="submit"
                  size="lg"
                  loading={form.formState.isSubmitting}
                  disabled={!!org.data && status !== "Reprovada" && !form.formState.isDirty}
                  className="w-fit"
                >
                  {rotuloBotao}
                </Button>
              )}
            </form>
          </Card>
        </div>
      )}
    </>
  );
}
