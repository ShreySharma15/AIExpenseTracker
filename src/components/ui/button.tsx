import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ComponentProps } from "react";

// Adapted from the shadcn/ui Radix Button recipe, using shared semantic Stash tokens.
const buttonVariants = cva(
  "inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 font-semibold disabled:pointer-events-none disabled:opacity-50",
  { variants: { variant: {
    default: "primary",
    outline: "secondary",
    destructive: "border border-[var(--pay)] bg-[var(--surface)] text-[var(--pay)]",
  } }, defaultVariants: { variant: "default" } },
);

export function Button({ className, variant, asChild = false, ...props }:
  ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Component = asChild ? Slot : "button";
  return <Component data-slot="button" className={twMerge(clsx(buttonVariants({ variant }), className))} {...props} />;
}
