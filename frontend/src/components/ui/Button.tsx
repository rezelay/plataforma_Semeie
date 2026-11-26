import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Link, type LinkProps } from "react-router";
import { cn } from "@/lib/forms";
import { buttonClasses, type ButtonSize, type ButtonVariant } from "./buttonStyles";
import { Icon, type IconName } from "./Icon";

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconLeft?: IconName;
  children?: ReactNode;
}

export interface ButtonProps extends CommonProps, ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
}

export type { ButtonSize, ButtonVariant };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, icon, iconLeft, loading, children, className, disabled, type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={buttonClasses(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner /> : iconLeft && <Icon name={iconLeft} size={17} />}
      {children}
      {!loading && icon && <Icon name={icon} size={17} />}
    </button>
  );
});

export function ButtonLink({
  variant,
  size,
  icon,
  iconLeft,
  children,
  className,
  ...props
}: CommonProps & LinkProps) {
  return (
    <Link className={buttonClasses(variant, size, className)} {...props}>
      {iconLeft && <Icon name={iconLeft} size={17} />}
      {children}
      {icon && <Icon name={icon} size={17} />}
    </Link>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent", className)}
    />
  );
}

export function IconButton({
  label,
  icon,
  className,
  ...props
}: { label: string; icon: IconName } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-full border border-primary/15 transition hover:bg-white",
        className,
      )}
      {...props}
    >
      <Icon name={icon} />
    </button>
  );
}
