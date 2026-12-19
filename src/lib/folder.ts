// 카테고리 폴더 꾸미기: 색, 얼굴, 장식, 스티커. 저장된 값이 이상해도 안전한 값으로 바꾼다.

export const FOLDER_COLORS = {
  blue: { label: "파랑", value: "#7ccdf4" },
  pink: { label: "분홍", value: "#f8a5c8" },
  yellow: { label: "노랑", value: "#f7d94c" },
  mint: { label: "민트", value: "#b8ecd0" },
  lime: { label: "연두", value: "#dbf39a" },
  orange: { label: "주황", value: "#f6ad45" },
  brown: { label: "갈색", value: "#b08254" },
  lilac: { label: "보라", value: "#cdb9f2" },
  white: { label: "하양", value: "#f3f1ec" },
  dark: { label: "먹색", value: "#57545a" },
} as const;

export const FOLDER_FACES = { none: "없음", smile: "방긋", happy: "신남", sleepy: "졸림", wink: "윙크", surprised: "깜짝" } as const;
export const FOLDER_ACCESSORIES = { none: "없음", bow: "리본", flower: "꽃", star: "별", ears: "귀", crown: "왕관" } as const;
export const MAX_STICKER = 2; // 글자(이모지) 수

export type FolderColor = keyof typeof FOLDER_COLORS;
export type FolderFace = keyof typeof FOLDER_FACES;
export type FolderAccessory = keyof typeof FOLDER_ACCESSORIES;
export type FolderStyle = { color: FolderColor; face: FolderFace; accessory: FolderAccessory; sticker: string; photo?: string };

export const MAX_PHOTO_CHARS = 200_000;

/** 앱에서 줄여 만든 사진(data URL)만 받는다. 가져온 백업 파일에 바깥 주소가 섞여 있어도 불러오지 않는다. */
const isPhoto = (v: unknown): v is string =>
  typeof v === "string" && v.length <= MAX_PHOTO_CHARS && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v);

/** 글자 단위로 잘라서 이모지가 반으로 잘리지 않게 한다 */
export function trimSticker(text: string): string {
  const parts = Array.from(new Intl.Segmenter("ko", { granularity: "grapheme" }).segment(text.trim()), (s) => s.segment);
  return parts.slice(0, MAX_STICKER).join("");
}

export function normalizeFolder(style: unknown): FolderStyle {
  const s = (typeof style === "object" && style !== null ? style : {}) as Partial<Record<keyof FolderStyle, unknown>>;
  const pick = <T extends object>(table: T, v: unknown, fallback: keyof T) =>
    typeof v === "string" && Object.hasOwn(table, v) ? (v as keyof T) : fallback;
  return {
    ...(isPhoto(s.photo) ? { photo: s.photo } : {}),
    color: pick(FOLDER_COLORS, s.color, "blue"),
    face: pick(FOLDER_FACES, s.face, "none"),
    accessory: pick(FOLDER_ACCESSORIES, s.accessory, "none"),
    sticker: typeof s.sticker === "string" ? trimSticker(s.sticker) : "",
  };
}
