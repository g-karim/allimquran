const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {Loader,validate,select,SURAH_NAMES,COUNTS,COPY,VERSION} = require('../allimquran/public/js/ibn-uthaymin.js');
const dataRoot = path.join(__dirname,'../allimquran/public/data/ibn-uthaymin');
const book = surah => JSON.parse(fs.readFileSync(path.join(dataRoot,`${surah}.json`)));
const response = data => ({ok:true,json:async()=>data});

test('all 1154 anchors match the credited partial source and checksums', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(dataRoot,'manifest.json')));
  assert.equal(manifest.book.author.id,13670);
  assert.deepEqual(manifest.empty_source_anchors,['81:29']);
  assert.equal(manifest.source_version,VERSION);
  assert.equal(manifest.source,'https://quranpedia.net/book/27804');
  assert.ok(manifest.license.en.includes('Republishing'));
  assert.deepEqual(Object.keys(manifest.surahs),Object.keys(SURAH_NAMES));
  assert.deepEqual(Object.keys(COUNTS),Object.keys(SURAH_NAMES));
  assert.equal(Object.keys(manifest.surahs).length,32);
  let count = 0;
  for (const [id,meta] of Object.entries(manifest.surahs)) {
    const raw = fs.readFileSync(path.join(dataRoot,`${id}.json`));
    assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),meta.sha256);
    const data = validate(JSON.parse(raw),Number(id));
    assert.deepEqual(data.entries.map(row=>row.ayah),meta.anchors);
    count += data.entries.length;
    for (const row of data.entries) for (const passage of row.passages) assert.equal(passage.page,null);
  }
  assert.equal(count,1154);
});
test('missing anchors never use the previous entry; surah mode preserves every passage', () => {
  const data = book(99);
  assert.deepEqual(select(data,8,'ayah'),[]);
  assert.ok(select(data,7,'ayah')[0].text.includes('فمن يعمل'));
  assert.equal(select(data,8,'surah').length,data.entries.length);
  assert.deepEqual(select(data,8,'surah').map(row=>row.text),data.entries.flatMap(row=>row.passages.map(p=>p.text)));
});
test('invalid author/book, version, surah, anchors and pages cannot be rendered', () => {
  for (const mutate of [d=>d.book=308,d=>d.surah=3,d=>d.version='other',d=>d.entries[0].ayah=0,d=>d.entries[0].passages[0].page=-1,d=>d.entries[0].passages[0].text='']) {
    const data = book(1); mutate(data); assert.throws(()=>validate(data,1));
  }
});
test('unavailable surahs do not fetch or silently substitute another tafsir', async () => {
  const loader = new Loader(()=>{throw new Error('must not fetch');});
  for (const surah of [42,51,61,100,114]) assert.equal(await loader.load(surah),null);
});
test('obsolete responses cannot replace a newer selection, even if transport ignores abort', async () => {
  const pending = [];
  const loader = new Loader((url,options)=>new Promise(resolve=>pending.push({url,options,resolve})));
  const first = loader.load(2), second = loader.load(1);
  assert.equal(pending[0].options.signal.aborted,true);
  pending[1].resolve(response(book(1))); assert.equal((await second).surah,1);
  pending[0].resolve(response(book(2))); assert.equal(await first,null);
  assert.equal(loader.cache.has(2),false);
});
test('retry recovers after failure and caches at most three surahs', async () => {
  let fail = true, calls = 0;
  const loader = new Loader(async url=>{calls++;if(fail)throw new Error('offline');return response(book(Number(url.match(/\/(\d+)\.json/)[1])));});
  await assert.rejects(loader.load(2)); fail = false;
  await loader.load(2,true); await loader.load(2); assert.equal(calls,2);
  for (const id of [1,49,50]) await loader.load(id);
  assert.equal(loader.cache.size,3); assert.equal(loader.cache.has(2),false);
});
test('all interface languages explicitly disclose partial coverage and no translation', () => {
  for (const lang of ['ru','en','ar']) assert.deepEqual(Object.keys(COPY[lang]),Object.keys(COPY.ru));
  assert.match(COPY.ru.note,/неполная/); assert.match(COPY.en.note,/partial/); assert.match(COPY.ar.note,/غير مكتملة/);
});
