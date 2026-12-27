import Link from "next/link";
import { Logo } from "./ui";

export function TopBar({ children }: { children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-20 border-b border-hairline bg-canvas/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="rounded-md focus-visible:outline-2 focus-visible:outline-primary-focus/50">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">{children}</div>
      </div>
    </header>
  );
}
