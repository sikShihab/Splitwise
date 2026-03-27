import { cn } from "@/lib/utils";

export function FairShareLogo({
  size = 44,
  wordmark = false,
  className,
}: {
  size?: number;
  wordmark?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex items-center gap-3", className)}>
      <span
        className="grid place-items-center rounded-[18px] bg-[image:var(--hero-gradient)] shadow-[0_16px_32px_rgba(213,94,136,0.22)]"
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        <svg width={Math.round(size * 0.66)} height={Math.round(size * 0.66)} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="24" cy="24" r="16" fill="rgba(255,255,255,0.92)" />
          <circle cx="40" cy="40" r="16" fill="rgba(47,27,47,0.88)" stroke="rgba(255,255,255,0.72)" strokeWidth="3" />
          <path d="M18 46L46 18" stroke="rgba(255,255,255,0.96)" strokeWidth="5" strokeLinecap="round" />
        </svg>
      </span>
      {wordmark ? (
        <span className="leading-none">
          <span className="block text-lg font-semibold tracking-tight text-[color:var(--foreground)]">FairShare</span>
          <span className="block pt-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[color:var(--muted-foreground)]">Shared money, clearer</span>
        </span>
      ) : null}
    </div>
  );
}
