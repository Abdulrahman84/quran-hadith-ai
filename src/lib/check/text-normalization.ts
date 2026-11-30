export function hasArabicText(value: string) {
  return /\p{Script=Arabic}/u.test(value);
}

export function normalizeCheckText(value: string) {
  const useArabic = hasArabicText(value);
  const normalized = useArabic
    ? value
        .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
        .replace(/\u0640/g, "")
        .replace(/[إأآٱ]/g, "ا")
        .replace(/ى/g, "ي")
    : value.toLowerCase();

  return normalized
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function checkTokens(value: string) {
  return normalizeCheckText(value).split(/\s+/).filter(Boolean);
}

const readableLetter = /\p{Script=Arabic}|[A-Za-z]/u;
const minimumReadableShare = 0.6;

/**
 * True for text whose letters are mostly neither Arabic nor basic Latin, such
 * as Arabic that was decoded with the wrong encoding ("ÿßÿ∑ŸÑŸàÿß"). Sending
 * it on would let the similarity judge read a meaning into noise.
 */
export function isUnreadableCheckText(value: string) {
  const letters = value.match(/\p{L}/gu) ?? [];

  if (letters.length === 0) {
    return true;
  }

  const readable = letters.filter((letter) => readableLetter.test(letter)).length;
  return readable / letters.length < minimumReadableShare;
}
