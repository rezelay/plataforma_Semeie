import { z } from "zod";

/** Mesmas regras de DocumentoFiscal do back-end: o servidor continua validando (RNF05). */
export function cpfValido(valor: string): boolean {
  const d = valor.replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const digito = (n: number) => {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return digito(9) === Number(d[9]) && digito(10) === Number(d[10]);
}

export function cnpjValido(valor: string): boolean {
  const d = valor.replace(/\D/g, "");
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const calc = (n: number) => {
    const pesos = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const soma = pesos.reduce((acc, peso, i) => acc + Number(d[i]) * peso, 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  return calc(12) === Number(d[12]) && calc(13) === Number(d[13]);
}

export const textoObrigatorio = (max: number, rotulo = "Campo") =>
  z
    .string()
    .trim()
    .min(1, `${rotulo} é obrigatório.`)
    .max(max, `Use no máximo ${max} caracteres.`);

export const email = z.string().trim().min(1, "Informe o e-mail.").email("Informe um e-mail válido.");

/** PoliticaSenha do back-end: 8+ caracteres, com letras e números. */
export const senhaForte = z
  .string()
  .min(8, "A senha deve ter ao menos 8 caracteres.")
  .regex(/[A-Za-zÀ-ú]/, "Inclua ao menos uma letra.")
  .regex(/\d/, "Inclua ao menos um número.");

/** Aceita "2,5", "1.250,5" e "2.5". Devolve NaN se não for número. */
export function paraNumero(valor: string): number {
  const v = valor.trim();
  return Number(v.includes(",") ? v.replace(/\./g, "").replace(",", ".") : v);
}

export const numeroPositivo = (mensagem = "Informe um valor maior que zero.") =>
  z
    .string()
    .trim()
    .min(1, "Informe um valor.")
    .refine((v) => paraNumero(v) > 0, mensagem);
