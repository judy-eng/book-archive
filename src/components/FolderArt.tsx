import { useId } from "react";
import { FOLDER_COLORS, normalizeFolder, type FolderStyle } from "@/lib/folder";

// 폴더 그림 (직접 그린 도형). 색, 얼굴, 장식, 스티커를 겹쳐 그린다.
const INK = "#2b2422";

function Face({ face }: { face: FolderStyle["face"] }) {
  if (face === "none") return null;
  const line = { fill: "none", stroke: INK, strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const dot = (x: number) => <circle cx={x} cy="62" r="4.5" fill={INK} />;
  const closed = (x: number) => <path d={`M${x - 6} 62q6 5 12 0`} {...line} />;
  return (
    <g>
      <ellipse cx="33" cy="72" rx="8" ry="5" fill="#f58ca0" opacity="0.55" />
      <ellipse cx="87" cy="72" rx="8" ry="5" fill="#f58ca0" opacity="0.55" />
      {face === "smile" && <>{dot(43)}{dot(77)}<path d="M52 70q4 6 8 0q4 6 8 0" {...line} /></>}
      {face === "happy" && <><path d="M37 64q6-9 12 0M71 64q6-9 12 0" {...line} /><path d="M51 69q9 16 18 0Z" fill={INK} /></>}
      {face === "sleepy" && <>{closed(43)}{closed(77)}<path d="M55 73h10" {...line} /></>}
      {face === "wink" && <>{dot(43)}{closed(77)}<path d="M51 70q9 9 18 0" {...line} /></>}
      {face === "surprised" && <>{dot(43)}{dot(77)}<ellipse cx="60" cy="74" rx="5" ry="6" fill={INK} /></>}
    </g>
  );
}

function Accessory({ kind, color }: { kind: FolderStyle["accessory"]; color: string }) {
  const edge = { stroke: INK, strokeWidth: 2.5, strokeLinejoin: "round" as const };
  if (kind === "bow") {
    return (
      <g {...edge} fill="#ec5f8f">
        <path d="M90 34 74 24v22ZM90 34l16-10v22Z" />
        <circle cx="90" cy="34" r="6" />
      </g>
    );
  }
  if (kind === "flower") {
    return (
      <g {...edge} fill="#fff">
        {[0, 72, 144, 216, 288].map((a) => (
          <circle key={a} cx={30 + 9 * Math.sin((a * Math.PI) / 180)} cy={34 - 9 * Math.cos((a * Math.PI) / 180)} r="7" />
        ))}
        <circle cx="30" cy="34" r="5.5" fill="#f7d94c" />
      </g>
    );
  }
  if (kind === "star") return <path {...edge} fill="#ffe25a" d="m92 22 4.5 9.5 10.5 1.3-7.8 7.2 2.1 10.3-9.3-5.2-9.3 5.2 2.1-10.3-7.8-7.2 10.5-1.3Z" />;
  if (kind === "ears") {
    return (
      <g {...edge} fill={color}>
        <circle cx="24" cy="30" r="12" />
        <circle cx="96" cy="30" r="12" />
        <circle cx="24" cy="30" r="5" fill="#f8a5c8" stroke="none" />
        <circle cx="96" cy="30" r="5" fill="#f8a5c8" stroke="none" />
      </g>
    );
  }
  if (kind === "crown") return <path {...edge} fill="#ffd23f" d="M44 38V18l9 10 7-14 7 14 9-10v20Z" />;
  return null;
}

export default function FolderArt({ style, className = "" }: { style?: unknown; className?: string }) {
  const s = normalizeFolder(style);
  const color = FOLDER_COLORS[s.color].value;
  const clip = useId();
  return (
    <svg aria-hidden="true" viewBox="0 0 120 100" className={className}>
      <path d="M6 18a8 8 0 0 1 8-8h30c3 0 5 1 7 3l8 9h47a8 8 0 0 1 8 8v12H6Z" fill={color} />
      <path d="M6 18a8 8 0 0 1 8-8h30c3 0 5 1 7 3l8 9h47a8 8 0 0 1 8 8v12H6Z" fill="#000" opacity="0.14" />
      <rect x="6" y="31" width="108" height="63" rx="8" fill={color} />
      {s.photo && (
        <>
          <clipPath id={clip}>
            <rect x="6" y="31" width="108" height="63" rx="8" />
          </clipPath>
          <image href={s.photo} x="6" y="31" width="108" height="63" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clip})`} />
        </>
      )}
      <rect x="6" y="31" width="108" height="3" fill="#fff" opacity="0.45" />
      <Face face={s.face} />
      <Accessory kind={s.accessory} color={color} />
      {s.sticker && (
        <text x="104" y="89" textAnchor="end" fontSize="18">
          {s.sticker}
        </text>
      )}
    </svg>
  );
}
