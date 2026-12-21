export const languages = Object.freeze({
  ko: Object.freeze({ label: "한국어", lang: "ko", inputLabel: "번역할 한국어 텍스트" }),
  "zh-Hans": Object.freeze({ label: "중국어 (간체)", lang: "zh-Hans", inputLabel: "번역할 중국어 텍스트" }),
});
export const initialSource = "ko";
export function oppositeLanguage(code) {
  if (code === "ko") return "zh-Hans";
  if (code === "zh-Hans") return "ko";
  throw new RangeError("Unsupported language");
}
