import type { ComponentProps } from "react";
import { AppLink } from "@/components/shell/app-link";

export type ButtonVariant = "primary" | "secondary" | "ink";

const base =
  "type-button rounded-control inline-flex h-12 items-center justify-center gap-2 px-4 text-center whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-signal text-ink focus-ring",
  secondary: "border-ink bg-paper text-ink focus-ring border",
  ink: "bg-ink text-paper focus-ring",
};

export function buttonClass(variant: ButtonVariant = "primary", extra = "") {
  return `${base} ${variants[variant]} ${extra}`.trim();
}

export function Button({
  variant = "primary",
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return (
    <button
      type={type}
      className={buttonClass(variant, className)}
      {...props}
    />
  );
}

export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: ComponentProps<typeof AppLink> & { variant?: ButtonVariant }) {
  return <AppLink className={buttonClass(variant, className)} {...props} />;
}
