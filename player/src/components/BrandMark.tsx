interface BrandMarkProps {
  size?: number
}

export function BrandMark({ size = 34 }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      role="img"
      aria-label="VidyaCompile logo"
    >
      <rect width="40" height="40" rx="11" fill="#F36E2B" />
      {/* Open stylized book base */}
      <path
        d="M9 13.5C9 12.1 10.1 11 11.5 11H18.5C19.3 11 20 11.7 20 12.5V28.5C20 28.5 18 26.8 14.5 26.8C11.5 26.8 9 28 9 28V13.5Z"
        fill="#FFFFFF"
      />
      <path
        d="M31 13.5C31 12.1 29.9 11 28.5 11H21.5C20.7 11 20 11.7 20 12.5V28.5C20 28.5 22 26.8 25.5 26.8C28.5 26.8 31 28 31 28V13.5Z"
        fill="#FCE9B8"
      />
      {/* Upward compile/vector spark */}
      <path
        d="M20 7L24.5 15.5H15.5L20 7Z"
        fill="#272C42"
        stroke="#FFFFFF"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  )
}
