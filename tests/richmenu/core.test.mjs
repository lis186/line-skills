import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync, cpSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { checkAreas } from '../../skills/line-richmenu/scripts/check-areas.mjs';
import { checkImage, sniff } from '../../skills/line-richmenu/scripts/check-image.mjs';
import { layout, renderDocument, main as previewMain } from '../../skills/line-richmenu/scripts/preview.mjs';
import { loadToken } from '../../shared/token.mjs';
import { compareMeasurements, rulerScale } from '../../shared/device.mjs';
const skill = new URL('../../skills/line-richmenu/', import.meta.url);
const menu = JSON.parse(readFileSync(new URL('references/templates/six-grid.json', skill)));
const clone = () => structuredClone(menu);
function png(w = 2500, h = 1686, bytes = 33) {
  const b = Buffer.alloc(bytes); Buffer.from([137,80,78,71,13,10,26,10]).copy(b); b.writeUInt32BE(13, 8); b.write('IHDR', 12); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return b;
}
function jpeg(marker = 0xc0) {
  return Buffer.from([255,216,255,224,0,4,0,0,255,marker,0,11,8,6,150,9,196,1,1,17,0,255,217]);
}
test('templates obey offline rules without overlap', () => {
  for (const name of ['six-grid', 'single-banner', 'two-columns']) {
    const result = checkAreas(JSON.parse(readFileSync(new URL(`references/templates/${name}.json`, skill))));
    assert.deepEqual(result, { issues: [], warnings: [] });
  }
});
test('PNG and baseline/progressive JPEG headers', () => {
  assert.deepEqual(sniff(png()), { format: 'png', width: 2500, height: 1686 });
  for (const marker of [0xc0, 0xc2]) assert.deepEqual(sniff(jpeg(marker)), { format: 'jpeg', width: 2500, height: 1686 });
  assert.deepEqual(checkImage(jpeg(), menu).issues, []);
});
test('truncated, malformed and unknown image headers fail closed', () => {
  for (const b of [Buffer.alloc(0), Buffer.from('GIF89a'), png().subarray(0, 28), jpeg().subarray(0, 19), Buffer.from([255,216,255,224,0,0])]) assert.throws(() => sniff(b));
  const b = png(); b.writeUInt32BE(12,8); assert.throws(() => sniff(b));
});
test('image limits include exact boundary, ratio and mismatch', () => {
  assert.deepEqual(checkImage(png(2500,1686,1_000_000), menu).issues, []);
  assert.match(checkImage(png(2500,1686,1_000_001), menu).issues.join(), /1 MB/);
  for (const [w,h] of [[799,250],[2501,250],[800,249],[800,552]]) assert.ok(checkImage(png(w,h), {size:{width:w,height:h}}).issues.length);
  for (const [w,h] of [[800,250],[1450,1000],[2500,1724]]) assert.deepEqual(checkImage(png(w,h), {size:{width:w,height:h}}).issues, []);
  assert.match(checkImage(png(), {size:{width:1200,height:400}}).issues.join(), /differ/);
});
test('field types, length boundaries, count, bounds and integer limits', () => {
  assert.ok(checkAreas(null).issues.length); assert.ok(checkAreas({}).issues.length);
  const m=clone(); m.name='中'.repeat(300); m.chatBarText='中'.repeat(14); assert.deepEqual(checkAreas(m).issues, []);
  m.name+='中'; m.chatBarText+='中'; assert.equal(checkAreas(m).issues.length,2);
  for (const b of [{x:-1},{width:0},{height:1.2},{y:2147483648},{x:2499}]) {
    const m=clone(); Object.assign(m.areas[0].bounds,b); assert.ok(checkAreas(m).issues.length);
  }
  for (const patch of [{selected:'false'},{areas:null},{size:{width:0,height:1}},{areas:Array(21).fill(menu.areas[0])}]) assert.ok(checkAreas({...clone(),...patch}).issues.length);
  const a=clone(); a.areas[0].action=null; assert.ok(checkAreas(a).issues.some(i=>i.includes('action')));
});
test('overlap, small targets and ambiguous emoji are warnings, touching edges are fine', () => {
  const m=clone(); m.chatBarText='😀'.repeat(8); m.areas[1].bounds = {...m.areas[0].bounds,width:2};
  const c=checkAreas(m); assert.deepEqual(c.issues,[]); assert.match(c.warnings.join(), /overlaps/); assert.match(c.warnings.join(), /44pt/); assert.match(c.warnings.join(),/Unicode/);
  assert.deepEqual(checkAreas(menu).warnings,[]);
});
test('known boxes at 430/375pt, menu origin and unmeasured bar', () => {
  const l=layout(menu); assert.ok(Math.abs(l.imageHeight-289.992)<1e-9); assert.equal(l.height,340);
  assert.equal(l.areas[0].index,1); assert.equal(l.areas[0].x,0); assert.ok(Math.abs(l.areas[0].width-143.276)<1e-9); assert.ok(Math.abs(l.areas[0].height-144.996)<1e-9);
  const right=l.areas[5]; assert.ok(Math.abs(right.x+right.width-430)<1e-9); assert.ok(Math.abs(right.y+right.height-l.imageHeight)<1e-9);
  assert.equal(layout(menu,375).width,375); assert.match(l.calibration,/unmeasured/);
  for (const w of [NaN,0,-1,1001,430.2]) assert.throws(()=>layout(menu,w));
});
test('hostile labels/actions remain inert and network is blocked by CSP', () => {
  const m=clone(); m.chatBarText='<b>&"'; m.areas[0].action={type:'uri',uri:'file:///etc/passwd',label:'<script>evil()</script>'};
  const html=renderDocument(m,png());
  assert.ok(html.includes('&lt;b&gt;&amp;&quot;')); assert.doesNotMatch(html,/<script|file:|evil\(\)|onerror/);
  assert.match(html,/default-src 'none'/); assert.match(html,/script-src 'none'/);
});
test('token precedence, no-store and failure fallback without exposing output', () => {
  const calls=[]; const run=(cmd,args,opts)=>{calls.push([cmd,args,opts]);return cmd==='op'?'':'keychain-token\n';};
  assert.equal(loadToken({LINE_VALIDATE_TOKEN:'env-token'},run),'env-token'); assert.equal(calls.length,0);
  assert.equal(loadToken({LINE_VALIDATE_NO_STORE:'1'},run),''); assert.equal(calls.length,0);
  assert.equal(loadToken({},run),'keychain-token'); assert.deepEqual(calls.map(c=>c[0]),['op','security']);
  assert.equal(calls[0][2].stdio[0],'ignore');
  assert.equal(loadToken({},()=>{throw new Error('secret');}),'');
});
test('both skill folders are standalone and shared copies match', async () => {
  for (const name of readdirSync(new URL('../../shared/',import.meta.url))) for (const sk of ['line-flex-message','line-richmenu']) assert.deepEqual(readFileSync(new URL(`../../shared/${name}`,import.meta.url)),readFileSync(new URL(`../../skills/${sk}/scripts/lib/${name}`,import.meta.url)));
  const dir=mkdtempSync(join(tmpdir(),'richmenu-copy-'));
  try {
    cpSync(skill,join(dir,'line-richmenu'),{recursive:true});
    const { main } = await import(pathToFileURL(join(dir,'line-richmenu/scripts/preview.mjs')).href);
    assert.equal(await main([join(dir,'line-richmenu/references/templates/six-grid.json'),'--boxes-only',join(dir,'boxes.json')]),0); assert.equal(JSON.parse(readFileSync(join(dir,'boxes.json'))).areas.length,6);
    assert.ok(!existsSync(join(dir,'preview.png')));
    cpSync(new URL('../../skills/line-flex-message/',import.meta.url),join(dir,'line-flex-message'),{recursive:true});
    const { renderDocument } = await import(pathToFileURL(join(dir,'line-flex-message/scripts/render.mjs')).href);
    const rendered=renderDocument({type:'bubble',body:{type:'box',layout:'vertical',contents:[]}});
    assert.match(rendered,/<html/);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
test('device helpers compare real supplied numbers, reject invalid ruler',()=>{
  assert.equal(rulerScale(600),3); assert.throws(()=>rulerScale(0));
  assert.equal(compareMeasurements({h:340},{h:340})[0].pass,true);
  assert.equal(compareMeasurements({},{h:340})[0].pass,false);
});
test('preview CLI refuses output/input collision and invalid options without touching inputs', async () => {
  const dir=mkdtempSync(join(tmpdir(),'richmenu-path-'));
  try {
    const input=join(dir,'menu.json'); cpSync(new URL('references/templates/six-grid.json',skill),input);
    const before=readFileSync(input);
    assert.equal(await previewMain([input,'--boxes-only',input]),2);
    assert.deepEqual(readFileSync(input),before);
    assert.equal(await previewMain([input,'--device','not-a-device','--boxes-only',join(dir,'boxes.json')]),2);
    assert.ok(!existsSync(join(dir,'boxes.json')));
    assert.equal(await previewMain([input,'--scale','Infinity','--boxes-only',join(dir,'boxes.json')]),2);
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
