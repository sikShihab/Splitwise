import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-full text-sm font-medium leading-none transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[color:var(--background)] enabled:active:scale-[0.985] disabled:cursor-not-allowed disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-[color:var(--primary)] text-[color:var(--primary-foreground)] shadow-[0_16px_32px_rgba(213,94,136,0.26)] enabled:hover:translate-y-[-1px] enabled:hover:brightness-105",
        secondary: "bg-[color:var(--secondary)] text-[color:var(--secondary-foreground)] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] enabled:hover:bg-[color:var(--accent)] enabled:hover:border-[color:var(--border)]",
        ghost: "bg-transparent text-[color:var(--foreground)] enabled:hover:bg-[color:var(--accent)]",
        outline: "border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--card)_84%,transparent)] text-[color:var(--foreground)] shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] enabled:hover:border-[color:var(--primary)] enabled:hover:bg-[color:var(--surface)]",
      },
      size: {
        default: "h-11 px-5",
        sm: "h-9 px-4 text-sm",
        lg: "h-12 px-6 text-base",
        icon: "h-11 w-11 rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
});
Button.displayName = "Button";

export { Button, buttonVariants };
