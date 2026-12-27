import { useTranslation } from "react-i18next";

const GRID_COLUMNS = Array.from({ length: 11 }, (_, index) => index * 40);
const GRID_ROWS = Array.from({ length: 8 }, (_, index) => 10 + index * 40);
const BARS = ["#fbf3e2", "#e2a73a", "#9fd8c6", "#2a7d6c", "#c24e26", "#6f4529"];

interface TestCardProps {
  presentCount: number;
  teamCount: number;
}

/** What the TV shows before the first draw. */
export function TestCard({ presentCount, teamCount }: TestCardProps) {
  const { t } = useTranslation("warmup");
  const presence =
    teamCount > presentCount
      ? t("testCard.presentOfTeam", { present: presentCount, team: teamCount })
      : t("testCard.present", { present: presentCount });

  return (
    <svg
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      className="block size-full"
      role="img"
      aria-label={t("testCard.label", { presence })}
      data-testid="warmup-test-card"
    >
      <rect width="400" height="300" fill="#8f8371" />
      <g stroke="#fbf3e2" strokeOpacity=".55">
        {GRID_COLUMNS.map((x) => (
          <path key={x} d={`M${x} 0V300`} />
        ))}
        {GRID_ROWS.map((y) => (
          <path key={y} d={`M0 ${y}H400`} />
        ))}
      </g>
      <clipPath id="warmup-test-card">
        <circle cx="200" cy="150" r="126" />
      </clipPath>
      <g clipPath="url(#warmup-test-card)">
        <rect x="70" y="20" width="260" height="262" fill="#fbf3e2" />
        {BARS.map((color, index) => (
          <rect
            key={color}
            x={70 + index * 43.4}
            y="86"
            width="44"
            height="64"
            fill={color}
          />
        ))}
        <rect x="70" y="150" width="260" height="62" fill="#1f150f" />
      </g>
      <circle
        cx="200"
        cy="150"
        r="126"
        fill="none"
        stroke="#fbf3e2"
        strokeWidth="4"
      />
      <g textAnchor="middle" fill="#2a1d14" fontSize="14" fontWeight="500">
        <text x="200" y="66">
          {t("testCard.startingSoon")}
        </text>
        <text x="200" y="189" fill="#ffe1a0" fontSize="25" fontWeight="700">
          {t("title")}
        </text>
        <text x="200" y="238">
          {presence}
        </text>
      </g>
    </svg>
  );
}
