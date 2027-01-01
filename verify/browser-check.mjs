import playwright from 'file:///C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.js';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
const {chromium}=playwright,origin='http://127.0.0.1:4173';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
const consoleErrors=[],pageErrors=[],external=[],failed=[],checks={};
page.on('console',message=>{if(message.type()==='error')consoleErrors.push(message.text());});
page.on('pageerror',error=>pageErrors.push(String(error)));
page.on('request',request=>{if(!request.url().startsWith(origin+'/'))external.push(request.url());});
page.on('requestfailed',request=>failed.push(`${request.url()} ${request.failure()?.errorText}`));
await page.goto(`${origin}/index.html?view=match`,{waitUntil:'load'});
await page.locator('canvas').waitFor({timeout:5000});
await page.evaluate(()=>window.GLASSLINE.showMatch());
await page.keyboard.press('Enter');
await page.waitForFunction(()=>window.GLASSLINE.match().stage==='slide'&&window.GLASSLINE.match().world.tick>=180);
await page.keyboard.down('Space');
await page.waitForFunction(()=>window.GLASSLINE.match().world.tick>=220);
checks.cover=await page.evaluate(async()=>{
  const { camera }=await import('/src/arena-render.js');
  const { projectWorldPoint }=await import('/src/camera3d.js');
  const { sweeperStations }=await import('/src/stones3d.js');
  const match=window.GLASSLINE.match(), world=match.world;
  const stations=sweeperStations(camera,world);
  const clearance=Math.min(...stations.flatMap(s=>world.stones.filter(r=>r.id!==world.active).map(r=>{
    const a=projectWorldPoint(camera,s.x,s.y,.5),b=projectWorldPoint(camera,r.x,r.y,.15);
    return Math.hypot(a.sx-b.sx,a.sy-b.sy);
  })));
  return {end:match.end,stage:match.stage,active:world.active,sweepers:stations.length,clearance,stamina:world.stamina,glaze:world.glaze.size};
});
await page.keyboard.up('Space');
await page.goto(`${origin}/index.html?view=match`,{waitUntil:'networkidle'});
checks.title=await page.title();
checks.canvas=await page.locator('canvas').count();
checks.content=await page.evaluate(()=>({halls:window.GLASSLINE.halls().length,skips:window.GLASSLINE.skips().length,calls:window.GLASSLINE.calls().length}));
for(const hall of ['oslo','sapporo','st-moritz','reykjavik','banff','edinburgh','innsbruck','kyoto','zurich','tromso','cortina','winnipeg']){
  await page.evaluate(id=>window.GLASSLINE.setHall(id),hall);
  checks[`hall_${hall}`]=await page.evaluate(()=>window.GLASSLINE.match().world.hall.id);
  assert.equal(checks[`hall_${hall}`],hall);
}
await page.keyboard.press('KeyH');checks.hallScreen=await page.evaluate(()=>window.GLASSLINE.state.view);
await page.mouse.click(130,370);checks.selectedHall=await page.evaluate(()=>window.GLASSLINE.state.hall);
await page.keyboard.press('KeyM');await page.keyboard.press('KeyS');checks.skip=await page.evaluate(()=>window.GLASSLINE.state.skipName);
const goal=await page.evaluate(async()=>{
  const { camera }=await import('/src/arena-render.js');
  const { projectWorldPoint }=await import('/src/camera3d.js');
  return projectWorldPoint(camera,.52,-.85);
});
await page.mouse.move(goal.sx,goal.sy);
checks.aim=await page.evaluate(()=>window.GLASSLINE.state.aim);
await page.keyboard.press('Digit8');checks.call=await page.evaluate(()=>window.GLASSLINE.state.called);
await page.mouse.click(870,740);checks.clickedCall=await page.evaluate(()=>window.GLASSLINE.state.called);
await page.keyboard.press('KeyV');checks.measure=await page.evaluate(()=>window.GLASSLINE.state.view);
await page.keyboard.press('KeyV');await page.keyboard.press('KeyL');checks.ends=await page.evaluate(()=>window.GLASSLINE.match().ends);
await page.evaluate(()=>window.GLASSLINE.loadPuzzle(13));checks.puzzle=await page.evaluate(()=>({view:window.GLASSLINE.state.view,index:window.GLASSLINE.state.puzzle,recorded:Boolean(window.GLASSLINE.match().last),ticks:window.GLASSLINE.match().last?.ticks??0,sweeps:window.GLASSLINE.match().last?.sweepInputs?.length??0}));
await page.evaluate(()=>window.GLASSLINE.replay());checks.replay=await page.evaluate(()=>window.GLASSLINE.state.view);
await page.mouse.move(650,654);await page.mouse.down();
checks.scrub=await page.evaluate(()=>window.GLASSLINE.state.replayPosition);
await page.mouse.up();
await page.goto(`${origin}/index.html?view=measure&hall=sapporo&frame=measure`,{waitUntil:'load'});
await page.locator('[data-frame-ready]').waitFor({timeout:5000});
checks.measurement=await page.evaluate(async()=>{
  const {scoreHouse}=await import('/src/rules.js'), result=scoreHouse(window.GLASSLINE.match().world.stones);
  return {points:result.points,team:result.team,red:result.order.find(r=>r.team==='red').distance.toFixed(2),
    gold:result.order.find(r=>r.team==='gold').distance.toFixed(2)};
});
await page.goto(`${origin}/index.html?view=puzzle&hall=banff&puzzle=13&frame=impact`,{waitUntil:'load'});
await page.locator('[data-frame-ready]').waitFor({timeout:5000});
checks.impact=await page.evaluate(()=>{
  const {state}=window.GLASSLINE,tick=Math.round(state.replay.duration*state.replayPosition);
  const world=state.replay.seek(tick);
  return {tick,duration:state.replay.duration,targets:world.stones.filter(r=>r.team==='gold').length,
    contacts:world.impacts.length,first:world.impacts[0]?.b,glaze:world.glaze.size};
});
checks.consoleErrors=consoleErrors;checks.pageErrors=pageErrors;checks.externalRequests=external;checks.failedRequests=failed;
const report={checks,counts:{consoleErrors:consoleErrors.length,pageErrors:pageErrors.length,externalRequests:external.length,failedRequests:failed.length}};
writeFileSync('verify/playwright-report.json',`${JSON.stringify(report,null,2)}\n`);
console.log(JSON.stringify(report));
await browser.close();
assert.deepEqual(Object.values(report.counts),[0,0,0,0]);
assert.match(checks.title,/^GLASSLINE 3D/);
assert.equal(checks.canvas,1);
assert.deepEqual(checks.content,{halls:12,skips:24,calls:8});
assert.ok(checks.cover.end===4&&checks.cover.stage==='slide'&&checks.cover.active==='red-8'&&
  checks.cover.sweepers===2&&checks.cover.clearance>=140&&checks.cover.stamina>=78&&
  checks.cover.stamina<=92&&checks.cover.glaze>0);
assert.equal(checks.hallScreen,'halls');assert.equal(checks.selectedHall,'st-moritz');
assert.equal(checks.skip,'Soren Vik');assert.equal(checks.call,8);assert.equal(checks.clickedCall,1);
assert.ok(Math.hypot(checks.aim.x-.52,checks.aim.y+.85)<.04);
assert.equal(checks.measure,'measure');assert.equal(checks.ends,8);
assert.ok(checks.puzzle.view==='puzzle'&&checks.puzzle.recorded&&checks.puzzle.index===13&&checks.puzzle.sweeps>=3);
assert.equal(checks.replay,'replay');assert.ok(Math.abs(checks.scrub-(650-449)/563)<.03);
assert.deepEqual(checks.measurement,{points:2,team:'red',red:'0.14',gold:'0.21'});
assert.ok(checks.impact.contacts>=1&&checks.impact.glaze>0&&checks.impact.targets===2);
assert.equal(checks.impact.first,'red-8');
