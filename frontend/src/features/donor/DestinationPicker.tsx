import { motion } from "framer-motion";
import { useState } from "react";
import { Link } from "react-router";
import { mensagemDeErro } from "@/api/client";
import { doacoesApi } from "@/api/endpoints";
import { chaves, useAcao, useLista } from "@/api/queries";
import type { Doacao, Organizacao } from "@/api/types";
import { useAuth } from "@/auth/AuthContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { ConfirmDialog } from "@/components/ui/Modal";
import { listaCascata } from "@/components/ui/motionVariants";
import { Pagination } from "@/components/ui/Navigation";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/States";
import { iniciais } from "@/lib/format";
import { categorias } from "@/lib/labels";

/** RF13 e RF14: organizações verificadas da cidade do doador que aceitam a categoria; o doador escolhe uma. */
export function DestinationPicker({ doacao }: { doacao: Doacao }) {
  const { usuario } = useAuth();
  const [pagina, setPagina] = useState(1);
  const [escolhida, setEscolhida] = useState<Organizacao | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const destinos = useLista([...chaves.doacoes, "destinos", doacao.id, pagina], () =>
    doacoesApi.destinosSugeridos(doacao.id, { pagina, tamanhoPagina: 5 }),
  );
  const direcionar = useAcao((orgId: string) => doacoesApi.direcionar(doacao.id, orgId), {
    sucesso: "Doação enviada! A organização tem até 24 horas para responder.",
    invalidar: [chaves.doacoes, chaves.notificacoes],
    toastErro: false,
    onSuccess: () => setEscolhida(null),
  });

  if (destinos.isPending) return <ListSkeleton linhas={3} />;
  if (destinos.isError) return <ErrorState error={destinos.error} onRetry={() => destinos.refetch()} />;
  if (destinos.data.itens.length === 0) {
    return (
      <EmptyState
        icon="map"
        title="Nenhuma organização disponível agora"
        description={`Não há organizações verificadas em ${usuario?.cidade} que aceitem ${categorias[doacao.categoria].toLowerCase()}. Você pode editar a categoria ou apoiar uma campanha ativa.`}
        action={
          <Link to="/campanhas" className="text-sm font-extrabold underline underline-offset-4">
            Ver campanhas
          </Link>
        }
      />
    );
  }

  return (
    <>
      <motion.ul variants={listaCascata.container} initial="hidden" animate="show" className="grid gap-3">
        {destinos.data.itens.map((org) => (
          <motion.li
            key={org.id}
            variants={listaCascata.item}
            className="grid gap-4 rounded-2xl border border-line bg-white p-4 transition hover:border-primary/40 sm:grid-cols-[auto_1fr_auto] sm:items-center"
          >
            <span className="grid size-12 place-items-center rounded-2xl bg-highlight/45 text-sm font-extrabold">
              {iniciais(org.nome)}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-extrabold">{org.nome}</h3>
                <Badge tom="success">Verificada</Badge>
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-secondary">
                <Icon name="map" size={14} /> {org.endereco} · {org.cidade}
              </p>
              <p className="mt-1 text-xs text-secondary">
                <b className="text-primary">Aceita:</b> {org.categoriasAceitas.map((c) => categorias[c]).join(", ")}
              </p>
            </div>
            <Button onClick={() => setEscolhida(org)} icon="arrow">
              Escolher
            </Button>
          </motion.li>
        ))}
      </motion.ul>
      <Pagination
        pagina={destinos.data.pagina}
        totalPaginas={destinos.data.totalPaginas}
        totalItens={destinos.data.totalItens}
        onChange={setPagina}
      />
      <ConfirmDialog
        open={!!escolhida}
        onClose={() => {
          setEscolhida(null);
          setErro(null);
        }}
        title={`Enviar para ${escolhida?.nome}?`}
        description="A organização terá 24 horas para aceitar ou recusar. Enquanto isso, a doação não pode ser oferecida a outra (RN05)."
        confirmLabel="Enviar doação"
        loading={direcionar.isPending}
        error={erro}
        onConfirm={() => escolhida && direcionar.mutate(escolhida.id, { onError: (e) => setErro(mensagemDeErro(e)) })}
      />
    </>
  );
}
