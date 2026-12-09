import type { UnidadeMedida } from "@/api/types";
import { unidades } from "./labels";

const numero = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const dataCurta = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
const dataHora = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const relativo = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });

export const formatarNumero = (valor: number) => numero.format(valor);

export const formatarQuantidade = (valor: number, unidade: UnidadeMedida) =>
  `${numero.format(valor)} ${unidades[unidade].curta}`;

/** Datas sem hora (DateOnly "2026-12-20") são lidas no fuso local para não "voltar um dia". */
export function lerData(valor: string): Date {
  return /^\d{4}-\d{2}-\d{2}$/.test(valor) ? new Date(`${valor}T00:00:00`) : new Date(valor);
}

export const formatarData = (valor: string | null | undefined) => (valor ? dataCurta.format(lerData(valor)) : "—");
export const formatarDataHora = (valor: string | null | undefined) =>
  valor ? dataHora.format(new Date(valor)).replace(",", " às") : "—";

export function tempoRelativo(valor: string): string {
  const diferenca = (new Date(valor).getTime() - Date.now()) / 1000;
  const passos: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["week", 604_800],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  for (const [unidade, segundos] of passos) {
    if (Math.abs(diferenca) >= segundos) return relativo.format(Math.round(diferenca / segundos), unidade);
  }
  return "agora mesmo";
}

/** "2026-12-01" de hoje + n dias, no fuso local (para atributos min/max de inputs). */
export function hojeISO(diasAMais = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + diasAMais);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Valor para <input type="datetime-local"> a partir de uma data. */
export function paraDatetimeLocal(data: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${data.getFullYear()}-${p(data.getMonth() + 1)}-${p(data.getDate())}T${p(data.getHours())}:${p(data.getMinutes())}`;
}

/** "2026-12-01T14:00" (hora local) → "2026-12-01T14:00:00-03:00", preservando o fuso do usuário. */
export function comFusoLocal(datetimeLocal: string): string {
  const data = new Date(datetimeLocal);
  const deslocamento = -data.getTimezoneOffset();
  const sinal = deslocamento >= 0 ? "+" : "-";
  const abs = Math.abs(deslocamento);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${datetimeLocal.length === 16 ? `${datetimeLocal}:00` : datetimeLocal}${sinal}${p(Math.floor(abs / 60))}:${p(abs % 60)}`;
}

export function formatarDocumento(doc: string): string {
  // A API já devolve CPF/CNPJ mascarados (LGPD), por exemplo "***.456.789-**": não há o que formatar.
  if (doc.includes("*")) return doc;
  const d = doc.replace(/\D/g, "");
  if (d.length === 11) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  if (d.length === 14) return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
  return doc;
}

export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter((p) => p.length > 2 || /^[A-ZÀ-Ú]/.test(p));
  return ((partes[0]?.[0] ?? "") + (partes.length > 1 ? partes[partes.length - 1][0] : (partes[0]?.[1] ?? "")))
    .toUpperCase();
}

export const codigoCurto = (id: string) => `#${id.slice(0, 8).toUpperCase()}`;

/** "1 organização" / "3 organizações". */
export const plural = (n: number, singular: string, pluralTexto: string) =>
  `${formatarNumero(n)} ${n === 1 ? singular : pluralTexto}`;
