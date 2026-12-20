export function SmansaMark({
  className = 'w-9 h-9',
  light = false,
}: {
  className?: string;
  light?: boolean;
}) {
  const gradId = light ? 'smansa-galaxy-light' : 'smansa-galaxy-dark';
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          {light ? (
            <>
              <stop offset="0%" stopColor="#145EFF" />
              <stop offset="100%" stopColor="#318BFF" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#0B2454" />
              <stop offset="100%" stopColor="#145EFF" />
            </>
          )}
        </linearGradient>
      </defs>
      <rect
        width="40"
        height="40"
        rx="10"
        fill={`url(#${gradId})`}
        stroke="#8BCBFF"
        strokeOpacity={light ? '0.45' : '0.35'}
        strokeWidth="1"
      />
      <path
        d="M20 7.5L30.5 11.8V19.6C30.5 25.6 26.2 30.2 20 32.5C13.8 30.2 9.5 25.6 9.5 19.6V11.8L20 7.5Z"
        stroke="#F5F8FF"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M20 13L25.5 15.8V21.2C25.5 23.6 23.3 25.8 20 27.1C16.7 25.8 14.5 23.6 14.5 21.2V15.8L20 13Z"
        fill="#8BCBFF"
        fillOpacity="0.28"
      />
      <path
        d="M16.8 19.8L19.1 22.1L23.5 17.5"
        stroke="#F5F8FF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
