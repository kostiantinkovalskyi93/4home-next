const paths = {
  right: "M2 12H22 M15 5L22 12L15 19",
  left: "M22 12H2 M9 5L2 12L9 19",
  upRight: "M5 19L19 5 M5 5H19V19",
  downRight: "M5 5L19 19 M5 19H19V5",
};

export function SiteArrow({
  direction = "right",
  inline = false,
}: {
  direction?: keyof typeof paths;
  inline?: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      width="1.1em"
      height="1.1em"
      style={{ display: inline ? "inline-block" : "block", verticalAlign: "middle", flexShrink: 0 }}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[direction]} />
    </svg>
  );
}
