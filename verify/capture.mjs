import playwright from 'file:///C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.js';
import sharp from 'file:///C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp/dist/index.cjs';
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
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
  ['1-cover.png','?view=match&hall=oslo&frame=cover'],
  ['2-measure.png','?view=measure&hall=sapporo&frame=measure'],
  ['3-halls-cup.png','?view=halls&hall=st-moritz&frame=hub'],
  ['4-puzzle-replay.png','?view=puzzle&hall=banff&puzzle=13&frame=impact'],
];
const images={};
try {
  for(const [file,query] of scenes){
    const cover=file==='1-cover.png';
    await page.goto(`${origin}/index.html${query.replace('&frame=cover','')}`,{waitUntil:'load'});
    const canvas=page.locator(cover?'canvas':'canvas[data-frame-ready="true"]');
    if(cover){
      await page.locator('canvas').waitFor({timeout:5000});
      await page.evaluate(()=>window.GLASSLINE.showMatch());
      await page.keyboard.press('Enter');
      await page.waitForFunction(()=>window.GLASSLINE.match().stage==='slide'&&window.GLASSLINE.match().world.tick>=180);
      await page.keyboard.down('Space');
      await page.waitForFunction(()=>window.GLASSLINE.match().world.tick>=220);
    }else{
      await canvas.waitFor({timeout:5000});
    }
    const shot=await canvas.screenshot({type:'png'});
    if(cover)await page.keyboard.up('Space');
    const input=await sharp(shot).png({compressionLevel:9,palette:true,quality:90,dither:0}).toBuffer();
    const {width,height}=await sharp(input).metadata();
    assert.equal(width,1280,file);assert.equal(height,800,file);
    assert.ok(input.length<=256*1024,`${file}: ${input.length} bytes`);
    writeFileSync(`screenshots/${file}`,input);
    images[file]={width,height,bytes:input.length};
  }
  assert.deepEqual(readdirSync('screenshots').sort(),scenes.map(([file])=>file).sort());
  const metadata={consoleErrors,pageErrors,external,failed,images};
  writeFileSync('verify/capture-report.json',`${JSON.stringify(metadata,null,2)}\n`);
  console.log(JSON.stringify(metadata));
  assert.deepEqual([...consoleErrors,...pageErrors,...external,...failed],[]);
} finally {
  await browser.close();
}
