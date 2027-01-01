import sharp from 'file:///C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp/dist/index.cjs';
import { mkdirSync } from 'node:fs';
mkdirSync('../verify',{recursive:true});
const root='screenshots',target='../verify';
const hero=await sharp(`${root}/1-cover.png`).resize(768,480,{fit:'fill'}).png({compressionLevel:9}).toBuffer();
const cells=await Promise.all(['2-measure.png','3-halls-cup.png','4-puzzle-replay.png'].map(file=>
  sharp(`${root}/${file}`).resize(256,150,{fit:'fill'}).png({compressionLevel:9}).toBuffer()));
await sharp({create:{width:768,height:630,channels:4,background:'#111726'}})
  .composite([{input:hero,left:0,top:0},...cells.map((input,index)=>({input,left:index*256,top:480}))])
  .png({compressionLevel:9}).toFile(`${target}/contact-sheet-v3-sim.png`);
await sharp(`${root}/1-cover.png`).resize(253,158,{fit:'fill'}).png({compressionLevel:9}).toFile(`${target}/cover-v3-253x158.png`);
await sharp(`${root}/1-cover.png`).resize(160,100,{fit:'fill'}).png({compressionLevel:9}).toFile(`${target}/cover-v3-160.png`);
