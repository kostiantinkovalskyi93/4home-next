import assert from "node:assert/strict";
import {createHash} from "node:crypto";
const base = "http://localhost:3000";
const hash = data => createHash("sha256").update(new Uint8Array(data)).digest("hex");
const get = (path, options={}) => fetch(new URL(path, base), {redirect:"error",signal:AbortSignal.timeout(30000),...options});
import {readFileSync} from "node:fs";
const map = await get("/image-sitemap.xml");
assert.equal(map.status,200);
assert.match(map.headers.get("content-type"),/^application\/xml/);
const current = await map.text();
const xml = process.argv[2] ? readFileSync(process.argv[2],"utf8") : current;
const site = "https://4home.kyiv.ua";
function entries(text) {
  return [...text.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([,block])=>({
    page:block.match(/<loc>([^<]+)/)[1],
    images:[...block.matchAll(/<image:loc>([^<]+)/g)].map(m=>m[1])
  }));
}
const expected = entries(xml);
assert.equal(new Set(expected.map(e=>e.page)).size,25);
const jobs = [];
for(const entry of expected){
  const slug = entry.page.split("/").pop();
  assert.equal(entry.page,site+"/portfolio/"+slug);
  entry.images=entry.images.map(src=>{
    const url = new URL(src);
    assert.equal(url.origin,"https://xnpzkjrsnburzugyotoh.supabase.co");
    const path="/images/portfolio/"+slug+"-"+url.pathname.split("/").pop();
    jobs.push([src,path]);
    return site+path;
  });
}
if(process.argv[2]){
  assert.ok(!current.includes("supabase.co"));
  assert.deepEqual(entries(current),expected);
  console.log("Sitemap OK: 25 projects, URLs and order match");
}
assert.equal(jobs.length,86,"Expected snapshot of 86 photos");
assert.equal(new Set(jobs.map(j=>j[1])).size,86);
let passed=0;
for (const [src,path] of jobs) {
  try {
    const response = await get(path);
    assert.equal(response.status,200);
    assert.equal(response.headers.get("content-type"),"image/webp");
    assert.equal(response.headers.get("x-robots-tag"),null);
    assert.match(response.headers.get("cache-control")||"",/must-revalidate/);
    const original = await get(src);
    assert.equal(original.status,200);
    assert.equal(hash(await response.arrayBuffer()),hash(await original.arrayBuffer()));
    console.log("OK",++passed,path);
  } catch (e) {console.error("FAIL",path,e.message);process.exitCode=1;}
}
const path=jobs[0][1];
const head=await get(path,{method:"HEAD"});
assert.equal(head.status,200);
const tag=head.headers.get("etag");
assert.ok(tag);
assert.equal((await get(path,{headers:{"If-None-Match":tag}})).status,304);
for(const bad of ["/images/portfolio/bad.webp",path.replace("portfolio/","portfolio/invalid-"),path.slice(0,-41)+"00000000-0000-0000-0000-000000000000.webp"])
  assert.equal((await get(bad)).status,404);
console.log(passed+"/86, HEAD, 304, 3 negative checks OK");
