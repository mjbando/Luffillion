/** The Battle Pass Mystery Box, with separate pieces for its opening animation. */
export default function MysteryBoxArt({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true" data-mystery-box-art="true">
      <g className="pc-body">
        <path fill="#231834" d="M3 11h18v9H3z" />
        <path fill="#581c87" d="M4 12h16v7H4z" />
        <path fill="#fbbf24" d="M10 12h4v7h-4z" />
      </g>
      <g className="pc-lid">
        <path fill="#231834" d="M3 5h18v7H3z" />
        <path fill="#7e22ce" d="M4 6h16v5H4z" />
        <path fill="#fbbf24" d="M3 10h18v2H3zM10 6h4v4h-4z" />
      </g>
      <g className="pc-lock">
        <path fill="#fef08a" d="M11 8h2v3h-1v2h-1v-3h1V9h-1zM11 14h2v2h-2z" />
      </g>
    </svg>
  );
}
