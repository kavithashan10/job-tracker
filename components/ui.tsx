"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-focus/50";

const buttonVariants = {
  primary: "bg-primary text-white hover:bg-primary-hover active:bg-primary-focus",
  secondary: "border border-hairline bg-surface-1 text-ink hover:border-hairline-strong hover:bg-surface-2",
  ghost: "text-ink-subtle hover:bg-surface-3 hover:text-ink",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof buttonVariants;
  size?: "md" | "sm";
  loading?: boolean;
};

export function Button({ variant = "secondary", size = "md", loading, className, children, disabled, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap transition-colors",
        "disabled:pointer-events-none disabled:opacity-50",
        focusRing,
        size === "md" ? "h-10 px-3.5 text-sm" : "h-8 px-2.5 text-[13px]",
        buttonVariants[variant],
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

const fieldBase =
  "w-full rounded-md border border-hairline bg-surface-1 px-3 text-sm text-ink placeholder:text-ink-tertiary transition-colors " +
  "focus:border-hairline-strong focus:outline-2 focus:outline-offset-0 focus:outline-primary-focus/50";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldBase, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldBase, "scrollbar-thin resize-y py-2.5 leading-relaxed", className)} {...props} />;
}

export function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-medium text-ink-muted">
      {children}
    </label>
  );
}

export function Badge({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-surface-3 px-2 py-0.5 text-xs text-ink-muted", className)}>
      {children}
    </span>
  );
}

/** A button that asks "are you sure?" by needing a second click within a few seconds. */
export function ConfirmButton({
  onConfirm,
  confirmLabel,
  children,
  ...props
}: Omit<ButtonProps, "onClick"> & { onConfirm: () => void; confirmLabel: string }) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <Button
      {...props}
      onClick={() => {
        if (armed) {
          clearTimeout(timer.current);
          setArmed(false);
          onConfirm();
        } else {
          setArmed(true);
          timer.current = setTimeout(() => setArmed(false), 4000);
        }
      }}
      className={cn(props.className, armed && "text-ink! bg-surface-4!")}
    >
      {armed ? confirmLabel : children}
    </Button>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      {/* Five bars stepping down: the five stages a job moves through. */}
      <span className="grid size-6 place-items-center rounded-md bg-primary" aria-hidden>
        <svg viewBox="0 0 16 16" className="size-3.5 text-white" fill="currentColor">
          <rect x="1.5" y="2" width="2" height="12" rx="1" />
          <rect x="4.5" y="4" width="2" height="10" rx="1" />
          <rect x="7.5" y="6" width="2" height="8" rx="1" />
          <rect x="10.5" y="8" width="2" height="6" rx="1" />
          <rect x="13.5" y="10" width="1.5" height="4" rx="0.75" opacity="0.55" />
        </svg>
      </span>
      <span className="text-[15px] font-semibold tracking-[-0.3px] text-ink">Job Tracker</span>
    </span>
  );
}
