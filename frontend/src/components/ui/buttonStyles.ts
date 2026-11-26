import { cn } from "@/lib/forms";

export type ButtonVariant = "primary" | "dark" | "secondary" | "ghost" | "danger" | "link" | "onDark";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-extrabold transition duration-200 disabled:cursor-not-allowed disabled:opacity-50 select-none whitespace-nowrap";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-highlight text-primary hover:bg-highlight-strong enabled:hover:-translate-y-0.5 shadow-[0_6px_18px_rgb(28_58_46/10%)]",
  dark: "bg-primary text-white hover:bg-primary-700 enabled:hover:-translate-y-0.5",
  secondary: "border border-primary/20 bg-white text-primary hover:border-primary hover:bg-primary/5",
  ghost: "text-primary hover:bg-primary/6",
  danger: "border border-error/30 bg-white text-error hover:bg-error/7 hover:border-error/60",
  link: "rounded-md px-1 text-primary underline underline-offset-4 hover:decoration-2",
  onDark: "border border-white/25 text-white hover:bg-white/10",
};

const sizes: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3.5 text-xs",
  md: "min-h-11 px-5 text-sm",
  lg: "min-h-13 px-7 text-[0.95rem]",
};

export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra?: string) {
  return cn(base, variants[variant], variant !== "link" && sizes[size], extra);
}
