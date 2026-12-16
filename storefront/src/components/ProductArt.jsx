// Drawn placeholders for the sample products, in the shop's two colours. A real photo (product.image) replaces them.
const TONES = {
  moss: { bg: "#1e3a2f", fg: "#efe8da", soft: "rgba(239,232,218,.28)" },
  sand: { bg: "#d8cbb0", fg: "#1e3a2f", soft: "rgba(30,58,47,.25)" },
  cream: { bg: "#f4eee0", fg: "#1e3a2f", soft: "rgba(30,58,47,.22)" },
  mist: { bg: "#b9c7bd", fg: "#1e3a2f", soft: "rgba(30,58,47,.25)" },
};

const SHAPES = {
  tote: (c) => (<>
    <path d="M110 190H290L312 408Q313 426 295 426H105Q87 426 88 408Z" fill={c.fg} />
    <path d="M152 192C150 104 250 104 248 192" stroke={c.fg} strokeWidth="9" fill="none" />
    <path d="M118 228H282" stroke={c.soft} strokeWidth="2" strokeDasharray="5 6" />
    <rect x="186" y="262" width="28" height="42" rx="3" fill={c.bg} opacity=".55" />
  </>),
  crossbody: (c) => (<>
    <rect x="108" y="232" width="184" height="142" rx="24" fill={c.fg} />
    <path d="M108 256Q108 232 132 232H268Q292 232 292 256V284Q200 340 108 284Z" fill={c.soft} />
    <circle cx="200" cy="304" r="9" fill={c.bg} />
    <path d="M126 236C88 90 312 90 274 236" stroke={c.fg} strokeWidth="6" fill="none" />
  </>),
  dress: (c) => (<>
    <path d="M168 132H232L240 222Q241 236 246 250L280 432H120L154 250Q159 236 160 222Z" fill={c.fg} />
    <path d="M172 132L178 78M228 132L222 78" stroke={c.fg} strokeWidth="5" />
    <path d="M158 246Q200 262 242 246" stroke={c.soft} strokeWidth="2" fill="none" />
  </>),
  set: (c) => (<>
    <path d="M142 108L182 94Q200 114 218 94L258 108L292 172L264 188L256 164V258H144V164L136 188L108 172Z" fill={c.fg} />
    <path d="M150 276H250L278 442H216L200 336L184 442H122Z" fill={c.fg} opacity=".86" />
    <path d="M200 112V258" stroke={c.soft} strokeWidth="2" />
  </>),
  sandal: (c) => (<>
    <path d="M86 384Q86 362 118 362L302 374Q324 378 324 394Q324 412 298 412H120Q86 412 86 384Z" fill={c.fg} />
    <rect x="252" y="412" width="36" height="46" fill={c.fg} />
    <path d="M140 364Q198 262 262 372" stroke={c.fg} strokeWidth="14" fill="none" />
    <path d="M268 376Q292 306 304 300" stroke={c.fg} strokeWidth="9" fill="none" />
  </>),
  scarf: (c) => (<>
    <path d="M200 86C262 128 332 150 332 222C332 302 262 334 200 424C138 334 68 302 68 222C68 150 138 128 200 86Z" fill={c.fg} />
    <path d="M200 130C240 158 290 176 290 224C290 282 244 306 200 366C156 306 110 282 110 224C110 176 160 158 200 130Z" stroke={c.bg} strokeWidth="2" fill="none" opacity=".6" />
    <path d="M200 176C222 192 248 204 248 230C248 262 224 276 200 306C176 276 152 262 152 230C152 204 178 192 200 176Z" stroke={c.bg} strokeWidth="2" fill="none" opacity=".6" />
  </>),
};

export default function ProductArt({ kind, tone = "sand", className = "", label }) {
  const c = TONES[tone] || TONES.sand;
  const shape = SHAPES[kind] || SHAPES.tote;
  return (
    <svg viewBox="0 0 400 500" className={className} preserveAspectRatio="xMidYMid slice" role="img" aria-label={label || "Product illustration"}>
      <rect width="400" height="500" fill={c.bg} />
      <circle cx="200" cy="250" r="168" fill={c.soft} opacity=".35" />
      {shape(c)}
    </svg>
  );
}

/** A real photo when the shop has one, otherwise the drawn placeholder. */
export function ProductImage({ product, tone, className = "" }) {
  if (product.image) return <img src={product.image} alt={product.name} loading="lazy" className={`${className} object-cover`} />;
  return <ProductArt kind={product.art} tone={tone || product.tone} className={className} label={product.name} />;
}
