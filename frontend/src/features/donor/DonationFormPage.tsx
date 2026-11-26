import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { doacoesApi } from "@/api/endpoints";
import { chaves, useDoacao } from "@/api/queries";
import { PageHeader } from "@/components/layout/Brand";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/States";
import { useTitle } from "@/lib/useTitle";
import { DonationForm } from "./DonationForm";

/** RF12 (nova doação) e RF18 (edição antes da coleta). */
export function DonationFormPage() {
  const { id } = useParams();
  const editando = !!id;
  useTitle(editando ? "Editar doação" : "Nova doação");
  const navigate = useNavigate();
  const qc = useQueryClient();
  const doacao = useDoacao(id);

  const salvar = async (dados: Parameters<typeof doacoesApi.cadastrar>[0]) => {
    const salva = editando ? await doacoesApi.editar(id!, dados) : await doacoesApi.cadastrar(dados);
    await qc.invalidateQueries({ queryKey: chaves.doacoes });
    await qc.invalidateQueries({ queryKey: chaves.notificacoes });
    if (editando) {
      toast.success("Doação atualizada.");
      navigate(`/doador/doacoes/${salva.id}`);
    } else {
      toast.success("Doação cadastrada! Agora escolha quem vai receber.");
      navigate(`/doador/doacoes/${salva.id}#destino`);
    }
  };

  const podeEditar = doacao.data && ["Cadastrada", "Aceita", "ColetaAgendada"].includes(doacao.data.status);

  return (
    <>
      <PageHeader
        eyebrow={editando ? "Editar doação" : "Área do doador"}
        back={editando ? { to: `/doador/doacoes/${id}`, label: "Voltar ao detalhe" } : undefined}
        title={
          editando ? (
            <>
              Ajuste os dados da <em>doação.</em>
            </>
          ) : (
            <>
              Cadastre uma nova <em>doação.</em>
            </>
          )
        }
        description={
          editando
            ? "Você pode editar enquanto a doação não for coletada (RF18)."
            : "Conte o que está disponível. Depois, você escolhe uma organização verificada da sua cidade."
        }
      />
      <Card className="max-w-[860px] sm:p-8">
        {editando && doacao.isPending ? (
          <ListSkeleton linhas={3} />
        ) : editando && doacao.isError ? (
          <ErrorState error={doacao.error} onRetry={() => doacao.refetch()} />
        ) : editando && !podeEditar ? (
          <EmptyState
            icon="lock"
            title="Esta doação não pode mais ser editada"
            description="Depois da coleta (ou do cancelamento) os dados ficam congelados (RN08)."
            action={<ButtonLink to={`/doador/doacoes/${id}`}>Voltar ao detalhe</ButtonLink>}
          />
        ) : (
          <DonationForm
            doacao={doacao.data}
            submitLabel={editando ? "Salvar alterações" : "Cadastrar e escolher destino"}
            onSubmit={salvar}
            onCancel={() => navigate(editando ? `/doador/doacoes/${id}` : "/doador")}
          />
        )}
      </Card>
    </>
  );
}
