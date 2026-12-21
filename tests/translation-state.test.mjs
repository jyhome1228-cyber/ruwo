import test from "node:test";
import assert from "node:assert/strict";
import { oppositeLanguage } from "../data/languages.mjs";
import { createState, setSource, setTarget, swapLanguages, setText, countCharacters } from "../js/pages/translation-state.mjs";
test("default and opposite languages", () => {
  assert.deepEqual(createState(), { source: "ko", target: "zh-Hans", text: "", result: null });
  assert.equal(oppositeLanguage("zh-Hans"), "ko");
  assert.throws(() => oppositeLanguage("en"), RangeError);
});
test("language change enforces distinct languages and preserves input", () => {
  const s = { ...createState("ko", "안녕하세요"), result: "old" };
  assert.deepEqual(setSource(s, "zh-Hans"), { source: "zh-Hans", target: "ko", text: "안녕하세요", result: null });
  assert.deepEqual(setTarget(s, "ko"), setSource(s, "zh-Hans"));
  assert.equal(s.result, "old");
});
test("swap twice returns original direction and preserves input", () => {
  const s = createState("ko", "你好");
  assert.deepEqual(swapLanguages(swapLanguages(s)), s);
});
test("edit and clear invalidate stale result", () => {
  const s = { ...createState("ko", "abc"), result: "old" };
  assert.equal(setText(s, "새 문장").result, null);
  assert.equal(setText(s, "").text, "");
});
test("count Unicode code points including whitespace and line breaks", () => {
  assert.equal(countCharacters(""), 0);
  assert.equal(countCharacters("한중中文"), 4);
  assert.equal(countCharacters("A 😀\n"), 4);
  assert.equal(countCharacters("e\u0301"), 2);
});
test("swap moves the visible translation (including selected tone) to the source without truncating it",()=>{
 const initial={...createState("ko","밥 먹었어?"),result:"您吃过饭了吗？"};
 assert.deepEqual(swapLanguages(initial),{source:"zh-Hans",target:"ko",text:"您吃过饭了吗？",result:null});
 const reverse={...createState("zh-Hans","你好"),result:"안녕하세요."};
 assert.equal(swapLanguages(reverse).text,"안녕하세요.");
 const long="中".repeat(201);
 assert.equal(swapLanguages({...initial,result:long}).text,long);
});
