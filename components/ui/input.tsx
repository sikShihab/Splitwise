import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "flex h-12 w-full rounded-2xl border border-[color:var(--input)] bg-[color:var(--surface)] px-4 py-3 text-sm text-[color:var(--foreground)] shadow-none outline-none transition focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] placeholder:text-[color:var(--muted-foreground)]",
      className,
    )}
    {...props}
  />
));
Input.displayName = "Input";

export { Input };
