/** The public PayPal donation page shared by the Daily Voyage and Ranked lobby. */
export const DONATION_URL = "https://www.paypal.com/donate/?hosted_button_id=ZTRQMLTUDVMC2";

/** Small, deliberately pixelated heart to match the rest of the game's art. */
export function PixelHeart({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 7 7" shapeRendering="crispEdges" className={className} aria-hidden="true">
      <path fill="#e11d48" d="M1 0h2v1h1V0h2v1h1v3H6v1H5v1H4v1H3V6H2V5H1V4H0V1h1z" />
      <path fill="#fecdd3" d="M1 1h2v1H2v1H1z" />
    </svg>
  );
}

export function DonationPanel() {
  return (
    <div className="px-5 py-6 text-center">
      <div className="mb-3 flex justify-center"><PixelHeart size={38} /></div>
      <h2 className="font-pixel-display text-xl text-rose-200">Support Luffillion</h2>
      <p className="mx-auto mt-2 max-w-xs text-lg leading-snug text-slate-300">
        Your donation helps keep the game running. Thank you for supporting the voyage!
      </p>
      <a href={DONATION_URL} target="_blank" rel="noopener noreferrer"
        className="mt-5 inline-flex min-h-11 items-center justify-center border-2 border-rose-300 bg-rose-900/60 px-5 py-2 font-pixel-display text-sm text-white hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-200">
        DONATE WITH PAYPAL <span className="sr-only">(opens in a new tab)</span>
      </a>
    </div>
  );
}
