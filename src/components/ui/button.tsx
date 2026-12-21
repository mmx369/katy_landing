import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost";

interface BaseButtonProps {
  variant?: ButtonVariant;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
}

interface LinkButtonProps extends BaseButtonProps {
  href: string;
}

interface NativeButtonProps extends BaseButtonProps {
  href?: never;
  type?: ComponentPropsWithoutRef<"button">["type"];
  disabled?: boolean;
}

type ButtonProps = LinkButtonProps | NativeButtonProps;

const variantClasses: Record<ButtonVariant, string> = {
  primary: "premium-cta-button",
  secondary: "premium-secondary-button",
  ghost:
    "bg-transparent text-[var(--color-midnight)] border border-transparent enabled:hover:bg-white/70 focus-visible:ring-2 focus-visible:ring-[var(--color-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-surface)]",
};

const baseClassName =
  "inline-flex cursor-pointer items-center justify-center rounded-full px-6 py-3 text-sm font-semibold tracking-tight transition-all duration-300 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-70";

export function Button(props: ButtonProps) {
  const variant = props.variant ?? "primary";
  const className = `${baseClassName} ${variantClasses[variant]} ${props.className ?? ""}`;
  const linkProps = props as LinkButtonProps;

  if (typeof linkProps.href === "string") {
    return (
      <Link href={linkProps.href} className={className} onClick={props.onClick}>
        {props.children}
      </Link>
    );
  }

  const nativeProps = props as NativeButtonProps;
  return (
    <button
      type={nativeProps.type ?? "button"}
      className={className}
      disabled={nativeProps.disabled}
      onClick={props.onClick}
    >
      {props.children}
    </button>
  );
}
