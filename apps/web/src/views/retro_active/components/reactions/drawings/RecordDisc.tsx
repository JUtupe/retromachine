import type { Ref } from "react";

/** The disc alone, 64 x 64, to put into an `<svg>` and turn round. */
export const RecordDisc = ({
  ref,
  className,
}: {
  ref?: Ref<SVGGElement>;
  className?: string;
}) => (
  <g ref={ref} className={className} style={{ transformOrigin: "32px 32px" }}>
    <circle cx="32" cy="32" r="29" fill="#1f150f" />
    <g fill="none" stroke="#4b382b" strokeWidth="1.2">
      <circle cx="32" cy="32" r="25" />
      <circle cx="32" cy="32" r="21" />
      <circle cx="32" cy="32" r="17" />
    </g>
    <path
      d="M32 32 14 9a29 29 0 0 1 14-6zM32 32l18 23a29 29 0 0 1-14 6z"
      fill="#ffffff"
      opacity="0.13"
    />
    <circle cx="32" cy="32" r="11.5" fill="#c24e26" />
    <path d="M32 20.5a11.5 11.5 0 0 1 0 23z" fill="#e2a73a" />
    <circle cx="32" cy="32" r="2.2" fill="#fbf3e2" />
  </g>
);
