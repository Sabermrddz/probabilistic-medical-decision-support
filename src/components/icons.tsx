import type { ReactNode, SVGProps } from "react";
import type { BodySystemId } from "@/lib/ids";

interface IconProps extends Omit<SVGProps<SVGSVGElement>, "children"> {
  size?: number;
}

function Svg({ size = 24, children, ...rest }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

// ---- Body-system icons --------------------------------------------------------------------------------------
export const BodyIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="4.8" r="2.4" />
    <path d="M12 8.2v6.3M6.8 11.2 12 8.9l5.2 2.3M9.4 21l2.6-6.5 2.6 6.5" />
  </Svg>
);
export const ThroatIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M8 3c0 3.2 1.2 4.4 1.2 8v9.5M16 3c0 3.2-1.2 4.4-1.2 8v9.5" />
    <path d="M9.2 8h5.6M9.2 12h5.6M9.2 16h5.6" />
  </Svg>
);
export const LungsIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3v8" />
    <path d="M10 8C7.5 8.6 5 12.6 4.5 17c-.2 2 1 3 2.5 3 2 0 3-1.5 3-3.5V8Z" />
    <path d="M14 8c2.5.6 5 4.6 5.5 9 .2 2-1 3-2.5 3-2 0-3-1.5-3-3.5V8Z" />
  </Svg>
);
export const EyeIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z" />
    <circle cx="12" cy="12" r="2.8" />
  </Svg>
);
export const StomachIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 3v5c-3 1-5 3.6-5 7a5 5 0 0 0 5 5h4c4 0 7-3 7-7 0-2-1.5-3.5-3.5-3.5H13V3" />
  </Svg>
);
export const DropletIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z" />
  </Svg>
);

const SYSTEM_ICONS: Record<BodySystemId, (p: IconProps) => ReactNode> = {
  general: BodyIcon,
  "nose-throat": ThroatIcon,
  "lungs-chest": LungsIcon,
  "head-eyes": EyeIcon,
  digestive: StomachIcon,
  metabolic: DropletIcon,
};

export function SystemIcon({ system, ...p }: IconProps & { system: BodySystemId }) {
  const Cmp = SYSTEM_ICONS[system];
  return <>{Cmp(p)}</>;
}

// ---- Brand ------------------------------------------------------------------------------------------------
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="30" height="30" rx="9" fill="#2563EB" />
      <path d="M10 10.5 16 21M22 10.5 16 21" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity=".9" />
      <circle cx="10" cy="10" r="3" fill="#fff" />
      <circle cx="22" cy="10" r="3" fill="#BFDBFE" />
      <circle cx="16" cy="22" r="3.6" fill="#fff" stroke="#1E3A8A" strokeWidth="1.4" />
    </svg>
  );
}

// ---- Actions ----------------------------------------------------------------------------------------------
export const ArrowRight = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 12h15M13 6l6 6-6 6" />
  </Svg>
);
export const ArrowLeft = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20 12H5M11 6l-6 6 6 6" />
  </Svg>
);
export const CheckIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m4 12.5 5 5L20 6.5" />
  </Svg>
);
export const SearchIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4.5 4.5" />
  </Svg>
);
export const CopyIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="8" y="8" width="12" height="12" rx="3" />
    <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
  </Svg>
);
export const DownloadIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
  </Svg>
);
export const ReplayIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5" />
  </Svg>
);
export const ChevronDown = (p: IconProps) => (
  <Svg {...p}>
    <path d="m6 9 6 6 6-6" />
  </Svg>
);
export const CloseIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Svg>
);
export const ImageIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <circle cx="9" cy="10" r="1.8" />
    <path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5" />
  </Svg>
);
export const FileIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
    <path d="M14 3v5h5M9 13h6M9 17h6" />
  </Svg>
);
export const FlagIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
  </Svg>
);
export const FlaskIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3" />
    <path d="M7.5 15h9" />
  </Svg>
);
export const QuestionIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .9-1 1.6M12 17h.01" />
  </Svg>
);
export const SpinnerIcon = (p: IconProps) => (
  <Svg {...p} style={{ animation: "spin .8s linear infinite" }}>
    <path d="M12 3a9 9 0 1 0 9 9" />
  </Svg>
);
export const PlusIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);
export const ResetIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 12a8 8 0 1 1 2.3 5.6M4 19v-5h5" />
  </Svg>
);
export const GridIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 4h16v16H4zM4 12h16M12 4v16" />
  </Svg>
);
export const NodesIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="6" cy="6" r="2.4" />
    <circle cx="18" cy="6" r="2.4" />
    <circle cx="12" cy="18" r="2.4" />
    <path d="m7.6 7.8 3.2 8M16.4 7.8l-3.2 8" />
  </Svg>
);
