import playwright from 'file:///C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.js';
import sharp from 'file:///C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp/dist/index.cjs';
import { mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
const { chromium }=playwright, origin='http://127.0.0.1:4173';
mkdirSync('screenshots',{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
const consoleErrors=[],pageErrors=[],external=[],failed=[];
page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text());});
page.on('pageerror',e=>pageErrors.push(String(e)));
page.on('request',r=>{if(!r.url().startsWith(origin+'/'))external.push(r.url());});
page.on('requestfailed',r=>failed.push(`${r.url()} ${r.failure()?.errorText}`));
const scenes=[
  ['1-cover.png','?view=match&hall=oslo'],
  ['2-measure.png','?view=measure&hall=sapporo'],
  ['3-halls-cup.png','?view=halls&hall=st-moritz'],
  ['4-puzzle-replay.png','?view=puzzle&hall=banff&puzzle=13'],
];
for(const [file,query] of scenes){
  await page.goto(`${origin}/index.html${query}`,{waitUntil:'networkidle'});
  await page.waitForTimeout(220);
  await page.screenshot({path:`screenshots/${file}`,type:'png'});
  const input=await sharp(`screenshots/${file}`).png({compressionLevel:9,palette:true,quality:85}).toBuffer();
  writeFileSync(`screenshots/${file}`,input);
}
const expected=scenes.map(([file])=>file).sort();
const actual=readdirSync('screenshots').filter(file=>file.endsWith('.png')).sort();
if(JSON.stringify(actual)!==JSON.stringify(expected))throw new Error(`stale or missing screenshot files: ${actual}`);
const metadata={consoleErrors,pageErrors,external,failed,images:Object.fromEntries(expected.map(file=>[file,{width:1280,height:800,bytes:statSync(`screenshots/${file}`).size}]))};
writeFileSync('verify/capture-report.json',JSON.stringify(metadata,null,2));
console.log(JSON.stringify(metadata));
await browser.close();
