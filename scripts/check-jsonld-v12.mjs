import assert from "node:assert/strict";

const site = "https://4home.kyiv.ua";
async function read(path) {
  const res = await fetch("http://localhost:3000" + path, {
    redirect: "error", signal: AbortSignal.timeout(30000)
  });
  assert.equal(res.status, 200, path);
  return res.text();
}

const xml = await read("/image-sitemap.xml");
const pages = new Set();
const photos = new Set();
for (const [, block] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
  const url = block.match(/<loc>([^<]+)<\/loc>/)[1];
  assert.ok(url.startsWith(site + "/portfolio/"));
  const path = new URL(url).pathname;
  const images = Array.from(block.matchAll(/<image:loc>([^<]+)<\/image:loc>/g), m => m[1]);
  assert.ok(images.length > 0);
  for (const image of images) {
    assert.ok(image.startsWith(site + "/images/portfolio/" + path.split("/").pop() + "-"));
    assert.ok(!photos.has(image),image);
    photos.add(image);
  }
  assert.ok(!pages.has(url),url);
  pages.add(url);
  const html = await read(path);
  const schemas = Array.from(html.matchAll(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi), m => JSON.parse(m[1]));
  const works = schemas.filter(s => s["@type"] === "CreativeWork");
  assert.equal(works.length,1,path);
  assert.equal(works[0].url,url);
  assert.deepEqual(works[0].image,images,path);
  assert.ok(schemas.some(s => s["@type"] === "BreadcrumbList"),path);
  console.log("OK",path,images.length);
}
assert.equal(pages.size,25);
assert.equal(photos.size,86);
console.log("PASS: 25 projects, 86 images, order and breadcrumbs OK");
