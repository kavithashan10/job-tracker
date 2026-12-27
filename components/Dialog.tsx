"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "./ui";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  /** "center" for a modal dialog, "side" for a drawer that slides in from the right. */
  placement?: "center" | "side";
  hideTitle?: boolean;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export function Dialog({ open, onOpenChange, title, description, placement = "center", hideTitle, headerActions, children }: Props) {
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-40 bg-black/70 data-[state=open]:animate-[fade-in_150ms_ease-out]" />
        <RadixDialog.Content
          className={cn(
            "lift fixed z-50 flex flex-col border-hairline-strong bg-surface-2 text-ink focus:outline-none",
            placement === "center"
              ? "top-1/2 left-1/2 max-h-[90vh] w-[calc(100vw-32px)] max-w-xl -translate-x-1/2 -translate-y-1/2 rounded-xl border data-[state=open]:animate-[pop-in_160ms_ease-out]"
              : "inset-y-0 right-0 w-full border-l md:w-[640px] data-[state=open]:animate-[slide-in_200ms_ease-out]",
          )}
        >
          <div className="flex items-center gap-3 border-b border-hairline px-5 py-3.5">
            <RadixDialog.Title className={cn("min-w-0 flex-1 truncate text-[15px] font-medium tracking-[-0.2px]", hideTitle && "sr-only")}>
              {title}
            </RadixDialog.Title>
            {hideTitle && <div className="flex-1" />}
            {headerActions}
            <RadixDialog.Close className="grid size-8 place-items-center rounded-md text-ink-subtle transition-colors hover:bg-surface-3 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary-focus/50">
              <X className="size-4" />
              <span className="sr-only">Close</span>
            </RadixDialog.Close>
          </div>
          <RadixDialog.Description className="sr-only">{description ?? title}</RadixDialog.Description>
          <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto">{children}</div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
