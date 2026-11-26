import { useWatch, type UseFormReturn } from "react-hook-form";
import { Input } from "@/components/ui/Field";
import { cn } from "@/lib/forms";
import { categorias, listaCategorias } from "@/lib/labels";
import type { OrgDados } from "./orgForm";

export function OrgFormFields({ form, disabled }: { form: UseFormReturn<OrgDados>; disabled?: boolean }) {
  const {
    register,
    formState: { errors },
  } = form;
  const marcadas = useWatch({ control: form.control, name: "categoriasAceitas" });
  return (
    <fieldset disabled={disabled} className="grid gap-4 disabled:opacity-70">
      <Input label="Nome da organização" placeholder="Nome público da organização" error={errors.nome?.message} {...register("nome")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="CNPJ"
          inputMode="numeric"
          placeholder="00.000.000/0000-00"
          help="Somente organizações com CNPJ válido podem ser verificadas."
          error={errors.cnpj?.message}
          {...register("cnpj")}
        />
        <Input
          label="Contato"
          placeholder="(61) 99999-0000 ou e-mail"
          help="Telefone ou e-mail do responsável."
          error={errors.contato?.message}
          {...register("contato")}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <Input label="Endereço completo" placeholder="Rua, número, complemento e bairro" error={errors.endereco?.message} {...register("endereco")} />
        <Input
          label="Cidade"
          placeholder="Ex.: Brasília"
          help="Doadores da mesma cidade verão sua organização."
          error={errors.cidade?.message}
          {...register("cidade")}
        />
      </div>
      <fieldset className="grid gap-2" aria-describedby="categorias-ajuda">
        <legend className="text-[0.8rem] font-extrabold">Tipos de alimento aceitos</legend>
        <p id="categorias-ajuda" className="text-xs text-secondary">
          Marque tudo o que a organização pode receber. Só aparecem doações dessas categorias.
        </p>
        <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {listaCategorias.map((c) => (
            <label
              key={c}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition",
                marcadas?.includes(c) ? "border-primary bg-highlight/30" : "border-primary/15 bg-white hover:border-primary",
              )}
            >
              <input type="checkbox" value={c} className="size-4 accent-primary" {...register("categoriasAceitas")} />
              {categorias[c]}
            </label>
          ))}
        </div>
        {errors.categoriasAceitas && (
          <p role="alert" className="text-xs font-bold text-error">
            {errors.categoriasAceitas.message}
          </p>
        )}
      </fieldset>
    </fieldset>
  );
}
