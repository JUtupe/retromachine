import type { SVGProps } from "react";

interface PartyPopperProps extends SVGProps<SVGSVGElement> {
  /** False while the string is being pulled and somebody else draws it. */
  hasString?: boolean;
}

export const PartyPopper = ({
  hasString = true,
  ...props
}: PartyPopperProps) => (
  <svg viewBox="0 0 64 64" overflow="visible" aria-hidden="true" {...props}>
    {hasString && (
      <g fill="none" stroke="#a58a70" strokeWidth="2.2">
        <path d="M32 50v7" />
        <circle cx="32" cy="61" r="3.6" />
      </g>
    )}
    <path d="M12 17h40L38 51H26z" fill="#2a7d6c" />
    <path d="M40 17h12L38 51h-4z" fill="#1c594d" />
    <path
      d="M15.3 25h33.4l-3.3 8H18.6zM21.9 41h20.2l-3.3 8H25.2z"
      fill="#e2a73a"
    />
    <ellipse cx="32" cy="17" rx="20" ry="5" fill="#1f150f" />
    <rect
      x="17"
      y="3"
      width="6"
      height="8"
      rx="1"
      transform="rotate(-20 20 7)"
      fill="#c24e26"
    />
    <rect
      x="29"
      y="-2"
      width="6"
      height="8"
      rx="1"
      transform="rotate(12 32 2)"
      fill="#e2a73a"
    />
    <circle cx="43" cy="6" r="3.6" fill="#e4608b" />
  </svg>
);
