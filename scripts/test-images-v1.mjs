import assert from "node:assert/strict";
import sharp from "sharp";
import {GET} from "../src/app/images/portfolio/[filename]/route.ts";
process.env.NEXT_PUBLIC_SUPABASE_URL="https://example.invalid";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="mock";
const id="11223344-1234-1234-1234-123456789012";
const filename="kitchen-"+id+".webp";
const bytes=await sharp({create:{width:5,height:5,channels:3,background:"white"}}).webp().toBuffer();
let mode="";
globalThis.fetch=async url=>{
 const q=url.searchParams;
 if(mode==="down") throw Error();
 if(url.pathname.endsWith("projects")){
   assert.equal(q.get("status"),"eq.published");
   return Response.json(mode==="hidden"?[]:[{id}]);
 }
 if(url.pathname.endsWith("media")){
   assert.equal(q.get("processing_status"),"eq.ready");
   assert.equal(q.get("media_type"),"eq.photo");
   assert.equal(q.get("project_id"),"eq."+id);
   return Response.json(mode==="deleted"?[]:[{web_path:mode==="wrong"?"card.webp":id+"/gallery/"+id+".webp"}]);
 }
 return new Response(mode==="broken"?"bad":bytes,{headers:{"Content-Type":"image/webp","X-Robots-Tag":"none"}});
};
const run=(name=filename,headers={},method="GET")=>GET(new Request("http://localhost/images/portfolio/"+name,{headers,method}),{params:Promise.resolve({filename:name})});
const r=await run();
assert.equal(r.status,200);
assert.equal(r.headers.get("x-robots-tag"),null);
assert.deepEqual(Buffer.from(await r.arrayBuffer()),bytes);
assert.equal((await run(filename,{"If-None-Match":r.headers.get("etag")})).status,304);
assert.equal((await run(filename,{},"HEAD")).body,null);
assert.equal((await run("bad")).status,404);
for(const [state,status] of Object.entries({hidden:404,deleted:404,wrong:404,broken:502,down:503})){
 mode=state;
 assert.equal((await run()).status,status);
}
console.log("PASS");
