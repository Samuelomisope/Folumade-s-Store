import { Monogram } from "./Logo.jsx";

const PHRASES = ["Bags, clothes and finishing touches", "Delivery to every state in Nigeria", "New pieces every week"];

/** A slow, endless strip of the shop's promises. Pauses on hover, stops if the visitor prefers less motion. */
export default function Marquee() {
  const row = [...PHRASES, ...PHRASES];
  return (
    <div className="marquee overflow-hidden border-y hairline bg-moss py-4 text-bone" aria-label={PHRASES.join(". ")}>
      <div className="marquee-track flex w-max" aria-hidden="true">
        {[0, 1].map((n) => (
          <div key={n} className="flex shrink-0 items-center">
            {row.map((p, i) => (
              <span key={i} className="flex items-center">
                <span className="font-display px-8 text-xl italic md:text-2xl">{p}</span>
                <Monogram size={30} />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
