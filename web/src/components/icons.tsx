import type { ReactNode } from "react";

/** One set, one stroke. Icons always sit beside visible text, so they are decorative. */
function Icon({ children, className = "size-5" }: { children: ReactNode; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      {children}
    </svg>
  );
}

export interface IconProps {
  className?: string;
}

export function PlayersIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
      <path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.6c1.9.9 3 2.8 3 5.4" />
    </Icon>
  );
}
export function DrawIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3 7h3.5c2 0 3.2 1 4.2 2.6l2.6 4.8C14.3 16 15.5 17 17.5 17H21" />
      <path d="M3 17h3.5c1.6 0 2.7-.6 3.6-1.7M13.9 8.7C14.8 7.6 15.9 7 17.5 7H21" />
      <path d="m18 4 3 3-3 3M18 14l3 3-3 3" />
    </Icon>
  );
}
export function HistoryIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </Icon>
  );
}
export function SearchIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20.5 20.5-4.5-4.5" />
    </Icon>
  );
}
export function SendIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M21 3 3 10l7 4 4 7 7-18ZM10 14l4-4" />
    </Icon>
  );
}
export function CopyIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </Icon>
  );
}
