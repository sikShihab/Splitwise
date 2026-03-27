import { CountryFlag } from "@/components/shared/country-flag";
import { cn, getInitials } from "@/lib/utils";
import { CountryCode } from "@/types/domain";

export function PersonAvatar({
  name,
  avatarUrl,
  flag,
  className,
  initialsClassName,
  showFlag = true,
}: {
  name: string;
  avatarUrl?: string | null;
  flag: CountryCode;
  className?: string;
  initialsClassName?: string;
  showFlag?: boolean;
}) {
  const initials = getInitials(name);

  return (
    <div className={cn("relative h-12 w-12 shrink-0", className)}>
      <div className="grid h-full w-full place-items-center overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#f4a6c6_0%,#c79cf7_55%,#8fb9ff_100%)] text-sm font-semibold text-white shadow-[0_12px_28px_rgba(122,75,128,0.22)]">
        {avatarUrl ? <img src={avatarUrl} alt={name} className="h-full w-full object-cover" /> : <span className={initialsClassName}>{initials}</span>}
      </div>
      {showFlag ? <CountryFlag code={flag} className="absolute -bottom-1 -right-1 h-4 w-6 rounded-[6px] bg-white" /> : null}
    </div>
  );
}

