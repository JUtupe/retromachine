import type { SVGProps } from "react";

interface HandProps {
  front: string;
  back: string;
}

const Hand = ({ front, back }: HandProps) => (
  <>
    <rect x="-11" y="-28" width="5.6" height="26" rx="2.8" fill={back} />
    <rect x="-5" y="-33" width="5.8" height="32" rx="2.9" fill={front} />
    <rect x="1" y="-32" width="5.8" height="30" rx="2.9" fill={front} />
    <rect x="7" y="-27" width="5.4" height="26" rx="2.7" fill={front} />
    <path d="M-11-6h23.4V8c0 8-5 13-11.7 13S-11 16-11 8z" fill={front} />
    <path d="M-11-6v14c0 8 5 13 11.7 13C-5 17-7 11-7 3v-9z" fill={back} />
    <path
      d="M11 4c6-2 9-6 11-11"
      stroke={front}
      strokeWidth="6.5"
      strokeLinecap="round"
      fill="none"
    />
  </>
);

/** They clap under a parent with `data-clapping`, see reactions.css. */
export const ClappingHands = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 64 64" overflow="visible" aria-hidden="true" {...props}>
    <path
      className="reaction-clap-sparks"
      d="M32 6V-2M20 8l-4-7M44 8l4-7"
      stroke="#c24e26"
      strokeWidth="3.4"
      strokeLinecap="round"
    />
    <g className="reaction-clap-left">
      <g transform="translate(23 40) rotate(-10) scale(-1 1)">
        <Hand front="#e2a73a" back="#b97f1f" />
      </g>
    </g>
    <g className="reaction-clap-right">
      <g transform="translate(41 40) rotate(10)">
        <Hand front="#f3c874" back="#d99a3d" />
      </g>
    </g>
  </svg>
);
