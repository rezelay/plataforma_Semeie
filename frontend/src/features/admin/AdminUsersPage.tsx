import { useState } from "react";
import { mensagemDeErro } from "@/api/client";
import { adminApi } from "@/api/endpoints";
import { chaves, useAcao, useLista } from "@/api/queries";
import type { PerfilUsuario, Usuario } from "@/api/types";
import { useAuth } from "@/auth/AuthContext";
import { PageHeader } from "@/components/layout/Brand";
import { Button } from "@/components/ui/Button";
import { Avatar, Badge } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/Modal";
import { DataTable, FilterChips, Pagination } from "@/components/ui/Navigation";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/States";
import { formatarData, formatarDocumento, iniciais } from "@/lib/format";
import { perfis, tiposDoador } from "@/lib/labels";
import { useTitle } from "@/lib/useTitle";

type FiltroAtivo = "" | "true" | "false";

/** RF05: listar e desativar contas. */
export function AdminUsersPage() {
  useTitle("Usuários");
  const { usuario: eu } = useAuth();
  const [perfil, setPerfil] = useState<PerfilUsuario | "">("");
  const [ativo, setAtivo] = useState<FiltroAtivo>("");
  const [pagina, setPagina] = useState(1);
  const [alvo, setAlvo] = useState<Usuario | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const lista = useLista([...chaves.admin, "usuarios", { perfil, ativo, pagina }], () =>
    adminApi.usuarios({ perfil: perfil || undefined, ativo: ativo === "" ? undefined : ativo === "true", pagina, tamanhoPagina: 10 }),
  );
  const desativar = useAcao((id: string) => adminApi.desativarUsuario(id), {
    sucesso: "Conta desativada.",
    invalidar: [chaves.admin],
    toastErro: false,
    onSuccess: () => setAlvo(null),
  });

  return (
    <>
      <PageHeader
        eyebrow="Administração"
        title={
          <>
            Usuários da <em>plataforma.</em>
          </>
        }
        description="Gerencie contas e situações de acesso. A desativação é lógica: o histórico é mantido."
      />
      <div className="mb-5 flex flex-wrap gap-3">
        <FilterChips<PerfilUsuario | "">
          label="Filtrar por perfil"
          value={perfil}
          onChange={(v) => {
            setPerfil(v);
            setPagina(1);
          }}
          options={[
            { value: "", label: "Todos os perfis" },
            { value: "Doador", label: "Doadores" },
            { value: "Organizacao", label: "Organizações" },
            { value: "Administrador", label: "Administradores" },
          ]}
        />
        <FilterChips<FiltroAtivo>
          label="Filtrar por situação"
          value={ativo}
          onChange={(v) => {
            setAtivo(v);
            setPagina(1);
          }}
          options={[
            { value: "", label: "Qualquer situação" },
            { value: "true", label: "Ativas" },
            { value: "false", label: "Desativadas" },
          ]}
        />
      </div>
      {lista.isPending ? (
        <ListSkeleton />
      ) : lista.isError ? (
        <ErrorState error={lista.error} onRetry={() => lista.refetch()} />
      ) : lista.data.itens.length === 0 ? (
        <EmptyState icon="users" title="Nenhum usuário encontrado" />
      ) : (
        <>
          <DataTable
            caption="Usuários da plataforma"
            rows={lista.data.itens}
            rowKey={(u) => u.id}
            columns={[
              {
                header: "Usuário",
                hideLabelOnMobile: true,
                cell: (u) => (
                  <span className="flex items-center gap-3">
                    <Avatar texto={iniciais(u.nome)} />
                    <span className="grid min-w-0">
                      <strong className="truncate">{u.nome}</strong>
                      <span className="truncate text-xs text-secondary">{u.email}</span>
                    </span>
                  </span>
                ),
              },
              {
                header: "Perfil",
                cell: (u) => (
                  <span className="grid">
                    <b>{perfis[u.perfil]}</b>
                    {u.tipoDoador && <span className="text-xs text-secondary">{tiposDoador[u.tipoDoador].titulo}</span>}
                  </span>
                ),
              },
              { header: "Documento", cell: (u) => formatarDocumento(u.documento) },
              { header: "Cidade", cell: (u) => u.cidade },
              { header: "Desde", cell: (u) => formatarData(u.criadoEm) },
              {
                header: "Situação",
                cell: (u) => <Badge tom={u.ativo ? "success" : "neutral"}>{u.ativo ? "Ativa" : "Desativada"}</Badge>,
              },
              {
                header: "Ações",
                hideLabelOnMobile: true,
                className: "md:text-right",
                cell: (u) =>
                  u.ativo && u.id !== eu?.id ? (
                    <Button variant="danger" size="sm" onClick={() => setAlvo(u)}>
                      Desativar
                    </Button>
                  ) : (
                    <span className="text-xs text-secondary">{u.id === eu?.id ? "Você" : "—"}</span>
                  ),
              },
            ]}
          />
          <Pagination
            pagina={lista.data.pagina}
            totalPaginas={lista.data.totalPaginas}
            totalItens={lista.data.totalItens}
            carregando={lista.isFetching}
            onChange={setPagina}
          />
        </>
      )}
      <ConfirmDialog
        open={!!alvo}
        onClose={() => {
          setAlvo(null);
          setErro(null);
        }}
        title={`Desativar a conta de ${alvo?.nome}?`}
        description="A pessoa perde o acesso à plataforma. O histórico de doações é mantido."
        confirmLabel="Desativar conta"
        variant="danger"
        loading={desativar.isPending}
        error={erro}
        onConfirm={() => alvo && desativar.mutate(alvo.id, { onError: (e) => setErro(mensagemDeErro(e)) })}
      />
    </>
  );
}
