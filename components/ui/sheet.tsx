"use client";

import type { HTMLAttributes, ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Sheet = Dialog.Root;
export const SheetTrigger = Dialog.Trigger;
export const SheetClose = Dialog.Close;

export function SheetPortal({ children }: { children: ReactNode }) {
  return <Dialog.Portal>{children}</Dialog.Portal>;
}

export function SheetOverlay({ className, ...props }: Dialog.DialogOverlayProps) {
  return <Dialog.Overlay className={cn("fixed inset-0 z-40 bg-black/45 backdrop-blur-sm transition-opacity duration-300 data-[state=closed]:opacity-0 data-[state=open]:opacity-100", className)} {...props} />;
}

export function SheetContent({ className, children, ...props }: Dialog.DialogContentProps) {
  return (
    <SheetPortal>
      <SheetOverlay />
      <Dialog.Content
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 max-h-[92vh] overflow-y-auto rounded-t-[32px] border border-[color:var(--border)] bg-[color:var(--card)] p-5 shadow-[0_-24px_80px_rgba(15,23,42,0.22)] outline-none transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=closed]:translate-y-8 data-[state=closed]:opacity-0 data-[state=open]:translate-y-0 data-[state=open]:opacity-100 sm:left-1/2 sm:max-w-[32rem] sm:-translate-x-1/2 sm:rounded-[32px] sm:data-[state=closed]:scale-[0.98] sm:data-[state=open]:scale-100",
          className,
        )}
        {...props}
      >
        <div className="mx-auto mb-5 h-1.5 w-14 rounded-full bg-[color:var(--border)]" />
        {children}
        <Dialog.Close className="absolute right-4 top-4 rounded-full p-2 text-[color:var(--muted-foreground)] transition hover:bg-[color:var(--accent)] enabled:active:scale-95">
          <X className="h-4 w-4" />
        </Dialog.Close>
      </Dialog.Content>
    </SheetPortal>
  );
}

export const SheetHeader = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("space-y-1 pr-10", className)} {...props} />
);
