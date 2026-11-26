import { Link } from "react-router";
import type { Campanha } from "@/api/types";
import { buttonClasses } from "@/components/ui/buttonStyles";
import { Icon } from "@/components/ui/Icon";
import { ProgressBar } from "@/components/ui/Motion";
import { formatarData, formatarQuantidade } from "@/lib/format";
import { categorias } from "@/lib/labels";
import { imagemDaCategoria } from "./campaignUtils";

export function CampaignCard({ campanha, destinoApoio }: { campanha: Campanha; destinoApoio: string }) {
  const pct = Math.min(100, campanha.percentualAtingido);
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[1.35rem] border border-primary/11 bg-background transition duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]">
      <div className="relative h-52 overflow-hidden">
        <img
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          src={imagemDaCategoria(campanha.categoria)}
        />
        <span className="absolute top-4 left-4 rounded-full bg-white/95 px-3 py-1.5 text-[0.7rem] font-extrabold tracking-[0.08em] uppercase">
          {categorias[campanha.categoria]}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        {campanha.organizacaoNome && (
          <p className="flex items-center gap-1.5 text-xs font-bold">
            <Icon name="building" size={14} />
            {campanha.organizacaoNome}
          </p>
        )}
        <h3 className="mt-3 text-[1.3rem] leading-7 font-extrabold tracking-[-0.025em]">
          {/* O link cobre o card inteiro, mas o nome acessível é só o título. */}
          <Link to={`/campanhas/${campanha.id}`} className="after:absolute after:inset-0 after:content-['']">
            {campanha.titulo}
          </Link>
        </h3>
        <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-secondary">
          <Icon name="map" size={14} />
          {campanha.cidade}
        </p>
        <div className="mt-auto pt-6">
          <ProgressBar value={pct} label={`Progresso da campanha ${campanha.titulo}`} />
          <div className="mt-2 flex justify-between gap-3 text-xs font-semibold text-secondary">
            <span className="text-primary">
              <b>{formatarQuantidade(campanha.quantidadeArrecadada, campanha.unidade)}</b> de{" "}
              {formatarQuantidade(campanha.meta, campanha.unidade)}
            </span>
            <span>
              <b className="text-primary">{Math.round(pct)}%</b> · até {formatarData(campanha.dataTermino)}
            </span>
          </div>
          <Link
            to={destinoApoio}
            className={buttonClasses("primary", "md", "relative z-10 mt-5 w-full justify-between rounded-xl")}
          >
            Apoiar campanha
            <Icon name="arrow" size={17} />
            <span className="sr-only">: {campanha.titulo}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
