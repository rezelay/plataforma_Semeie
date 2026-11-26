import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { mensagemDeErro } from "@/api/client";
import { adminApi } from "@/api/endpoints";
import { chaves, useAcao, useLista } from "@/api/queries";
import type { Organizacao } from "@/api/types";
import { PageHeader } from "@/components/layout/Brand";
import { Button } from "@/components/ui/Button";
import { Badge, DescriptionList } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Navigation";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/States";
import { formatarDataHora, formatarDocumento, tempoRelativo } from "@/lib/format";
import { categorias } from "@/lib/labels";
import { useTitle } from "@/lib/useTitle";

const invalidar = [chaves.admin, chaves.organizacoes];

function CartaoPendente({ org, onReprovar }: { org: Organizacao; onReprovar: () => void }) {
  const aprovar = useAcao(() => adminApi.aprovar(org.id), {
    sucesso: `${org.nome} foi aprovada e já pode receber doações.`,
    invalidar,
  });
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 40, transition: { duration: 0.25 } }}
      className="grid gap-6 rounded-[var(--radius-card)] border border-l-[6px] border-line border-l-warning bg-white p-5 shadow-[var(--shadow-card)] sm:p-6 lg:grid-cols-[1fr_auto]"
    >
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tom="warning">Pendente</Badge>
          <span className="text-xs font-semibold text-secondary" title={formatarDataHora(org.criadoEm)}>
            enviada {tempoRelativo(org.criadoEm)}
          </span>
        </div>
        <h2 className="mt-2 text-xl font-extrabold tracking-[-0.02em]">{org.nome}</h2>
        <DescriptionList
          className="mt-4 lg:grid-cols-3"
          itens={[
            { rotulo: "CNPJ", valor: formatarDocumento(org.cnpj) },
            { rotulo: "Cidade", valor: org.cidade },
            { rotulo: "Contato", valor: org.contato },
            { rotulo: "Endereço", valor: org.endereco, largo: true },
            { rotulo: "Alimentos aceitos", valor: org.categoriasAceitas.map((c) => categorias[c]).join(", "), largo: true },
          ]}
        />
      </div>
      <div className="flex flex-wrap content-end gap-3 lg:flex-col lg:items-stretch">
        <Button onClick={() => aprovar.mutate(undefined)} loading={aprovar.isPending} iconLeft="check">
          Aprovar
        </Button>
        <Button variant="danger" onClick={onReprovar}>
          Reprovar
        </Button>
      </div>
    </motion.li>
  );
}

/** RF08: fila de organizações pendentes — aprovar, ou reprovar com motivo. */
export function AdminVerificationPage() {
  useTitle("Verificação de organizações");
  const [pagina, setPagina] = useState(1);
  const [reprovando, setReprovando] = useState<Organizacao | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const lista = useLista([...chaves.admin, "organizacoes", { status: "Pendente", pagina }], () =>
    adminApi.organizacoes({ status: "Pendente", pagina, tamanhoPagina: 10 }),
  );
  const reprovar = useAcao(({ id, motivo }: { id: string; motivo: string }) => adminApi.reprovar(id, motivo), {
    sucesso: "Organização reprovada. O responsável verá o motivo no painel.",
    invalidar,
    toastErro: false,
    onSuccess: () => setReprovando(null),
  });

  return (
    <>
      <PageHeader
        eyebrow="Moderação"
        title={
          <>
            Organizações <em>pendentes.</em>
          </>
        }
        description="Confira os dados antes de liberar o recebimento de doações. A reprovação exige um motivo, que o responsável verá para corrigir e reenviar."
        action={lista.data && <Badge tom="warning" className="px-3.5 py-2 text-sm">{lista.data.totalItens} na fila</Badge>}
      />
      {lista.isPending ? (
        <ListSkeleton linhas={3} />
      ) : lista.isError ? (
        <ErrorState error={lista.error} onRetry={() => lista.refetch()} />
      ) : lista.data.itens.length === 0 ? (
        <EmptyState icon="shield" title="Fila vazia" description="Nenhuma organização aguardando verificação. Bom trabalho!" />
      ) : (
        <>
          <ul className="grid gap-4">
            <AnimatePresence initial={false}>
              {lista.data.itens.map((o) => (
                <CartaoPendente key={o.id} org={o} onReprovar={() => setReprovando(o)} />
              ))}
            </AnimatePresence>
          </ul>
          <Pagination
            pagina={lista.data.pagina}
            totalPaginas={lista.data.totalPaginas}
            totalItens={lista.data.totalItens}
            onChange={setPagina}
          />
        </>
      )}
      <ConfirmDialog
        open={!!reprovando}
        onClose={() => {
          setReprovando(null);
          setErro(null);
        }}
        title={`Reprovar ${reprovando?.nome}?`}
        description="O responsável verá o motivo e poderá corrigir os dados e reenviar para análise."
        confirmLabel="Reprovar"
        variant="danger"
        loading={reprovar.isPending}
        motivo={{ label: "Motivo da reprovação", obrigatorio: true, placeholder: "Ex.: CNPJ não corresponde à razão social informada." }}
        error={erro}
        onConfirm={(motivo) =>
          reprovando && reprovar.mutate({ id: reprovando.id, motivo }, { onError: (e) => setErro(mensagemDeErro(e)) })
        }
      />
    </>
  );
}
