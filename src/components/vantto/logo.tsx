import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <img
      src="/favicon.svg"
      alt=""
      width={40}
      height={40}
      className={cn("size-9 shrink-0", className)}
    />
  );
}
