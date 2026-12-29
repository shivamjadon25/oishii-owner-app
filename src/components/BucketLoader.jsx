export default function BucketLoader({ size = 72, className = '', label = 'Loading' }) {
  return (
    <div
      role="status"
      aria-label={label}
      className={`inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
      >
        <circle cx="60" cy="60" r="52" fill="#B91C1C" />
        <g>
          <path
            d="M52 44 C46 37, 52 29, 49 22 C54 27, 55 34, 54 41 Z"
            fill="#FBF8F3"
            className="animate-steam animate-steam-1"
          />
          <path
            d="M60 41 C56 32, 65 25, 61 15 C68 23, 66 32, 62 40 Z"
            fill="#FBF8F3"
            className="animate-steam animate-steam-2"
          />
          <path
            d="M67 43 C65 36, 72 30, 70 23 C75 29, 73 36, 69 42 Z"
            fill="#FBF8F3"
            className="animate-steam animate-steam-3"
          />
        </g>
        <g transform="rotate(28 74 52)">
          <rect
            x="69"
            y="26"
            width="6"
            height="34"
            rx="2.5"
            fill="#B91C1C"
            stroke="#FBF8F3"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <rect
            x="78"
            y="29"
            width="5.5"
            height="31"
            rx="2.5"
            fill="#B91C1C"
            stroke="#FBF8F3"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        </g>
        <path
          d="M27 56 L53 49 L62 56 L72 50 L92 55 L96 63 L85 95 C84 97 82 98 80 98 L40 98 C38 98 36 97 35 95 L24 63 Z"
          fill="#FBF8F3"
          stroke="#FBF8F3"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M28 57 L53 51 L62 58 L72 52 L91 56 L94 63 L83 94 L37 94 L26 63 Z"
          fill="#FBF8F3"
          stroke="#B91C1C"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M26 63 L85 66 L94 63"
          stroke="#B91C1C"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M85 66 L83 94"
          stroke="#B91C1C"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path d="M27 62 L32 56 L53 51 L56 61 Z" fill="#B91C1C" opacity="0.92" />
        <path
          d="M48 84 Q60 79 73 83"
          stroke="#B91C1C"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M43 75 H49 M46 72 V78 C46 80 51 80 52 77 M56 73 V78 C56 80 60 80 62 76 M66 73 V78 C66 80 71 79 72 75 M75 73 V78"
          stroke="#1C1917"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
