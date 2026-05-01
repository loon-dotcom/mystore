interface APLogoProps {
  size?: number;
  className?: string;
}

export default function APLogo({ size = 32, className = '' }: APLogoProps) {
  const h = Math.round(size * 0.85);
  return (
    <svg
      width={size}
      height={h}
      viewBox="0 0 56 48"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Atelier Paralel"
    >
      <text
        x="28"
        y="42"
        textAnchor="middle"
        fontFamily="Georgia, 'Times New Roman', Palatino, serif"
        fontSize="44"
        fontWeight="400"
        letterSpacing="-4"
        fill="currentColor"
      >
        AP
      </text>
    </svg>
  );
}
