import { chromium, firefox, webkit } from "playwright";
import assert from "node:assert/strict";
const engine=process.argv[2];
const type={chromium,firefox,webkit}[engine];
if(!type)throw new Error("Specify chromium, firefox, or webkit");
const url=process.env.RUWO_TEST_URL||"https://jyhome1228-cyber.github.io/ruwo/?qa=1";
const browser=await type.launch({headless:true});
const page=await browser.newPage();
let externalTranslations=[];
page.on("request",request=>{
 const u=new URL(request.url());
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
 for(const [source,text,expect] of cases){
  await page.locator("#source-language").selectOption(source);
  await page.locator("#source-text").fill(text);
  const start=Date.now();
  await page.locator("#translate-submit").click();
  await page.waitForFunction(()=>/자체 번역 (완료|실패)/.test(document.querySelector("#service-status").textContent),{},{timeout:300000});
  const status=await page.locator("#service-status").innerText(),output=await page.locator("#translation-result").innerText();
  console.log(JSON.stringify({engine,version:browser.version(),source,text,output,status,elapsedMs:Date.now()-start}));
  assert.match(status,/자체 번역 완료/);assert.match(output,expect);
 }
 assert.equal(externalTranslations.length,0);
 console.log(JSON.stringify({engine,status:"passed",cases:cases.length,externalTranslationRequests:externalTranslations.length}));
}finally{await browser.close();}
