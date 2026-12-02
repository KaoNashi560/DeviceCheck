interface LogoProps {
  className?: string;
}

export function Logo({ className = 'w-8 h-8' }: LogoProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="32"
        height="32"
        rx="9"
        className="fill-indigo-600 dark:fill-indigo-500"
      />
      <rect
        x="7"
        y="10.5"
        width="22"
        height="15"
        rx="3.5"
        stroke="white"
        strokeWidth="1.9"
        strokeOpacity="0.95"
      />
      <path
        d="M11 18.2H13.6L15.4 14.5L17.4 21.2L19.4 17.5L21 19.2L25 14.8"
        stroke="#22D3EE"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
