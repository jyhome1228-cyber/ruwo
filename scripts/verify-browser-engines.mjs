import { chromium, firefox, webkit } from "playwright";
import assert from "node:assert/strict";
const engine=process.argv[2];
const type={chromium,firefox,webkit}[engine];
if(!type)throw new Error("Specify chromium, firefox, or webkit");
const url=process.env.RUWO_TEST_URL||"https://jyhome1228-cyber.github.io/ruwo/?qa=1";
const browser=await type.launch({headless:true});
const page=await browser.newPage();
let externalTranslations=[],assetRequests=0;
page.on("request",request=>{
 const u=new URL(request.url());
 if(/model-assets-v27|9120b81445cc26b3a2f0dc05eca893e5a089da83|firefox-settings-attachments/.test(u.href))assetRequests++;
 if(/mymemory|translate\.googleapis|api\.microsofttranslator/i.test(u.hostname))externalTranslations.push(request.url());
});
page.on("pageerror",error=>console.error("page error",error.message));
const cases=[
 ["ko","내일 오후 3시까지 견적서를 보내 주세요.",/明天.*3.*(?:点|時)/u],
 ["ko","배송비는 5,000원입니다.",/5,?000.*韩元/u],
 ["zh-Hans","你好，今天的天气真好。",/안녕.*날씨/u],
 ["zh-Hans","我还没有付款。",/아직.*(?:지불|결제|돈)/u]
];
try{
 await page.goto(url);await page.waitForFunction(()=>document.querySelector("#service-status")?.textContent.includes("RUWO 자체 번역"));
 const run=async(source,text,expect,route)=>{
  await page.locator("#source-language").selectOption(source);
  await page.locator("#source-text").fill(text);
  const start=Date.now();
  await page.locator("#translate-submit").click();
  await page.waitForFunction(()=>/자체 번역 (완료|실패)/.test(document.querySelector("#service-status").textContent),{},{timeout:300000});
  const status=await page.locator("#service-status").innerText(),output=await page.locator("#translation-result").innerText();
  console.log(JSON.stringify({engine,version:browser.version(),source,text,output,status,elapsedMs:Date.now()-start,route}));
  assert.match(status,/자체 번역 완료/);assert.match(output,expect);
  if(route==="phrase")assert.match(status,/회화 표현/);
  if(route==="trade")assert.match(status,/전문 표현/);
  if(route==="cache")assert.match(status,/이전 결과/);
 };
 await run("ko","밥 먹었어?",/^你吃饭了吗？$/u,"phrase");
 assert.equal(assetRequests,0,"reviewed phrase must not download a model");
 await page.locator("#tone-select").selectOption("1");
 assert.equal(await page.locator("#translation-result").innerText(),"您吃过饭了吗？");
 await page.locator("#swap-languages").click();
 assert.equal(await page.locator("#source-language").inputValue(),"zh-Hans");
 assert.equal(await page.locator("#source-text").inputValue(),"您吃过饭了吗？");
 assert.equal(await page.locator("#character-count").innerText(),Array.from("您吃过饭了吗？").length+" / 200자");
 assert.equal(await page.locator("#translation-result").innerText(),"번역 결과가 여기에 표시됩니다.");
 await run("ko","OEM 생산이 가능한가요?",/^请问可以做OEM代工吗？$/u,"trade");
 await page.locator("#swap-languages").click();
 assert.equal(await page.locator("#source-text").inputValue(),"请问可以做OEM代工吗？");
 assert.equal(await page.locator("#target-language").inputValue(),"ko");
 await page.locator("#translate-submit").click();
 await page.waitForFunction(()=>document.querySelector("#service-status").textContent.includes("자체 번역 완료"));
 assert.equal(await page.locator("#translation-result").innerText(),"OEM 생산이 가능한가요?");
 await page.locator("#swap-languages").click();
 assert.equal(await page.locator("#source-text").inputValue(),"OEM 생산이 가능한가요?");
 await run("ko","개당 단가는 12.50위안입니다.",/^单价为12\.50元人民币\/件。$/u,"trade");
 await run("zh-Hans","最低起订量为1,250件。",/^최소 주문 수량은 1,250개입니다\.$/u,"trade");
 await run("zh-Hans","请不要发出不良品。",/^불량품은 출고하지 말아 주세요\.$/u,"trade");
 await run("ko","잔금은 검수 완료 후 지급하겠습니다.",/^验货完成后我们会支付尾款。$/u,"trade");
 assert.equal(assetRequests,0,"trade and reverse swap must not download a model");
 await run("ko","다같이 망하자",/^大家一起完蛋吧。$/u,"phrase");
 await run("zh-Hans","吃饭了吗？",/^밥 먹었어\?$/u,"phrase");
 for(const [source,text,expect] of cases)await run(source,text,expect,"ai");
 // Actual reported sentence, then switch across both neural directions again.
 await run("zh-Hans","骄傲的人,看看邮件。",/[가-힣]/u,"ai");
 const warmedAssets=assetRequests;
 await run("ko","모델을 다시 불러오는지 확인합니다.",/[\u3400-\u9fff]/u,"ai");
 await run("zh-Hans","请在明天上午检查邮件。",/[가-힣]/u,"ai");
 assert.equal(assetRequests,warmedAssets,"verified model files must be reused after changing directions");
 const assetsBefore=assetRequests;
 await run(...cases[0],"cache");
 assert.equal(assetRequests,assetsBefore,"exact cache must not fetch a model after language switch");
 await page.setViewportSize({width:375,height:812});
 await run("ko","오늘 뭐 해?",/^你今天干嘛呢？$/u,"phrase");
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,"mobile horizontal overflow");
 await page.locator("#tone-select").selectOption("1");
 assert.equal(await page.locator("#translation-result").innerText(),"请问您今天有什么安排？");
 assert.equal(externalTranslations.length,0);
 console.log(JSON.stringify({engine,status:"passed",cases:18,swapChecks:3,modelCacheReuse:true,externalTranslationRequests:externalTranslations.length}));
}finally{await browser.close();}
