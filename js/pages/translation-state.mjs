import { initialSource, oppositeLanguage } from "../../data/languages.mjs?v=151";
export function createState(source = initialSource, text = "") {
  return { source, target: oppositeLanguage(source), text: String(text), result: null };
}
export function setSource(state, source) {
  return { ...state, source, target: oppositeLanguage(source), result: null };
}
export function setTarget(state, target) {
  return setSource(state, oppositeLanguage(target));
}
export function swapLanguages(state) {
  // Preserve original input until an actual translation result exists.
  return setSource(state, state.target);
}
export function setText(state, text) {
  return { ...state, text: String(text), result: null };
}
export function countCharacters(text) {
  // Unicode code points: includes whitespace and line breaks; not grapheme clusters.
  return Array.from(text).length;
}

