import { CountryCode } from "@/types/domain";
import { cn } from "@/lib/utils";

export function CountryFlag({ code, className }: { code: CountryCode; className?: string }) {
  return (
    <span className={cn("inline-flex h-5 w-7 overflow-hidden rounded-md border border-black/5 shadow-sm", className)} aria-hidden="true">
      <svg viewBox="0 0 28 20" className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
        {renderFlag(code)}
      </svg>
    </span>
  );
}

function renderFlag(code: CountryCode) {
  switch (code) {
    case "BD":
      return (
        <>
          <rect width="28" height="20" fill="#006A4E" />
          <circle cx="12" cy="10" r="5.2" fill="#F42A41" />
        </>
      );
    case "US":
      return (
        <>
          <rect width="28" height="20" fill="#B22234" />
          {Array.from({ length: 6 }).map((_, index) => <rect key={index} y={index * 3 + 1.5} width="28" height="1.5" fill="#fff" />)}
          <rect width="12" height="10.8" fill="#3C3B6E" />
          {Array.from({ length: 3 }).map((_, row) => Array.from({ length: 4 }).map((__, column) => (
            <circle key={`${row}-${column}`} cx={2 + column * 2.5} cy={2 + row * 3} r="0.55" fill="#fff" />
          )))}
        </>
      );
    case "AU":
      return (
        <>
          <rect width="28" height="20" fill="#012169" />
          <path d="M0 0h12v9H0z" fill="#012169" />
          <path d="M0 0l12 9M12 0L0 9" stroke="#fff" strokeWidth="2.4" />
          <path d="M0 0l12 9M12 0L0 9" stroke="#C8102E" strokeWidth="1" />
          <path d="M6 0v9M0 4.5h12" stroke="#fff" strokeWidth="3.2" />
          <path d="M6 0v9M0 4.5h12" stroke="#C8102E" strokeWidth="1.5" />
          <circle cx="20" cy="6" r="1.4" fill="#fff" />
          <circle cx="23" cy="10" r="1" fill="#fff" />
          <circle cx="19" cy="13" r="1.2" fill="#fff" />
          <circle cx="23" cy="16" r="1.2" fill="#fff" />
          <circle cx="16" cy="16" r="1" fill="#fff" />
        </>
      );
    case "GB":
      return (
        <>
          <rect width="28" height="20" fill="#012169" />
          <path d="M0 0l28 20M28 0L0 20" stroke="#fff" strokeWidth="4" />
          <path d="M0 0l28 20M28 0L0 20" stroke="#C8102E" strokeWidth="1.8" />
          <path d="M14 0v20M0 10h28" stroke="#fff" strokeWidth="5" />
          <path d="M14 0v20M0 10h28" stroke="#C8102E" strokeWidth="2.4" />
        </>
      );
    case "CA":
      return (
        <>
          <rect width="28" height="20" fill="#fff" />
          <rect width="6" height="20" fill="#D80621" />
          <rect x="22" width="6" height="20" fill="#D80621" />
          <path d="M14 4l1.4 3.2 3-.8-1.8 2.7 2.5 1.8-3 .2.4 3.4-2.5-2.1-2.5 2.1.4-3.4-3-.2 2.5-1.8-1.8-2.7 3 .8z" fill="#D80621" />
        </>
      );
    case "IN":
      return (
        <>
          <rect width="28" height="6.66" fill="#FF9933" />
          <rect y="6.66" width="28" height="6.68" fill="#fff" />
          <rect y="13.34" width="28" height="6.66" fill="#138808" />
          <circle cx="14" cy="10" r="2.2" fill="none" stroke="#000080" strokeWidth="0.8" />
          <circle cx="14" cy="10" r="0.4" fill="#000080" />
        </>
      );
    case "SG":
      return (
        <>
          <rect width="28" height="10" fill="#EF3340" />
          <rect y="10" width="28" height="10" fill="#fff" />
          <circle cx="7" cy="6" r="3.3" fill="#fff" />
          <circle cx="8.3" cy="6" r="2.7" fill="#EF3340" />
          <circle cx="11" cy="4.3" r="0.45" fill="#fff" />
          <circle cx="12.3" cy="5.8" r="0.45" fill="#fff" />
          <circle cx="12.1" cy="7.6" r="0.45" fill="#fff" />
          <circle cx="10.4" cy="8.6" r="0.45" fill="#fff" />
          <circle cx="9.3" cy="6.8" r="0.45" fill="#fff" />
        </>
      );
    case "EU":
      return (
        <>
          <rect width="28" height="20" fill="#003399" />
          {Array.from({ length: 12 }).map((_, index) => {
            const angle = (index / 12) * Math.PI * 2;
            return <circle key={index} cx={14 + Math.cos(angle) * 5.2} cy={10 + Math.sin(angle) * 5.2} r="0.6" fill="#FFCC00" />;
          })}
        </>
      );
    case "GLOBAL":
    default:
      return (
        <>
          <rect width="28" height="20" fill="#E9D7F7" />
          <circle cx="14" cy="10" r="6.2" fill="none" stroke="#6B4B74" strokeWidth="1.2" />
          <path d="M8 10h12M14 4a11 11 0 010 12M14 4a11 11 0 000 12" stroke="#6B4B74" strokeWidth="1" fill="none" />
        </>
      );
  }
}

