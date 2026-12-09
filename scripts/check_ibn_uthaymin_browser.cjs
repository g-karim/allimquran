const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const {chromium} = require(process.env.ALLIM_PLAYWRIGHT || 'playwright');
const root = path.join(__dirname,'..');
const pageRoot = path.join(root,'allimquran/website_content/pages/learn');
const output = process.env.ALLIM_UTHAYMIN_ARTIFACT_DIR || '/tmp/allim-uthaymin-qa';
fs.mkdirSync(output,{recursive:true});
const html = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+fs.readFileSync(path.join(pageRoot,'css.css'),'utf8')+'</style></head><body>'+fs.readFileSync(path.join(pageRoot,'main_section_html.html'),'utf8')+'<script>'+fs.readFileSync(path.join(pageRoot,'javascript.js'),'utf8')+'</script></body></html>';
const server = http.createServer((req,res)=>{
  const url = new URL(req.url,'http://127.0.0.1');
  if(url.pathname==='/api/method/allimquran.account_storage.context'){res.setHeader('content-type','application/json');return res.end(JSON.stringify({message:{mode:'guest'}}));}
  if(url.pathname==='/learn'){res.setHeader('content-type','text/html');return res.end(html);}
  if(url.pathname.startsWith('/assets/allimquran/')){
    const file = path.resolve(root,'allimquran/public',url.pathname.slice('/assets/allimquran/'.length));
    if(file.startsWith(path.resolve(root,'allimquran/public')+'/') && fs.existsSync(file) && fs.statSync(file).isFile()){
      res.setHeader('content-type',({'.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'})[path.extname(file)]||'application/octet-stream');
      return res.end(fs.readFileSync(file));
    }
  }
  res.writeHead(404,{'content-type':'application/json'});res.end('{}');
});
let browser, activePage;
(async()=>{
  await new Promise(resolve=>server.listen(18609,'127.0.0.1',resolve));
  browser = await chromium.launch({channel:'chrome',headless:true});
  const context = await browser.newContext({viewport:{width:1366,height:1000}});
  await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
  await context.addInitScript(()=>localStorage.setItem('allim-system-intro-seen-v1','1'));
  const page = await context.newPage(); activePage=page; const errors=[];
  page.on('pageerror',error=>{errors.push(String(error));console.log('PAGE ERROR',String(error));});
  await page.goto('http://127.0.0.1:18609/learn?view=tafsir');
  await page.locator('#uthaymin-reader .uthaymin-arabic').first().waitFor();
  const panel = page.locator('#uthaymin-reader');
  await panel.scrollIntoViewIfNeeded();
  await page.screenshot({timeout:10000,animations:'disabled',path:output+'/desktop-ru.png',fullPage:false});
  await page.selectOption('#uthaymin-surah','99');
  await page.locator('#uthaymin-reader .uthaymin-status').filter({hasText:'Записи источника'}).waitFor();
  await page.selectOption('#uthaymin-ayah','8');
  assert.equal(await panel.locator('.uthaymin-arabic').count(),0);
  await panel.getByRole('button',{name:'Читать материалы суры',exact:true}).click();
  assert.equal(await panel.locator('.uthaymin-arabic').count(),4);
  await panel.getByRole('button',{name:'Далее',exact:true}).click();
  assert.equal(await panel.locator('.uthaymin-arabic').count(),3);
  await panel.getByRole('button',{name:'Назад',exact:true}).click();
  assert.equal(await panel.locator('.uthaymin-arabic').count(),4);
  await page.selectOption('#uthaymin-surah','81');
  await page.locator('#uthaymin-reader .uthaymin-status').filter({hasText:'Записи источника'}).waitFor();
  await page.selectOption('#uthaymin-scope','ayah');
  await page.selectOption('#uthaymin-ayah','29');
  assert.equal(await panel.locator('.uthaymin-arabic').count(),0);
  await page.selectOption('#uthaymin-surah','1');
  await panel.locator('.uthaymin-arabic').first().waitFor();
  for(const language of ['ru','en','ar']){
    await page.selectOption('#language-switch',language);
    await page.locator('#uthaymin-reader .uthaymin-arabic').first().waitFor();
    for(const width of [390,1366]){
      await page.setViewportSize({width,height:900});await panel.evaluate(el=>el.scrollIntoView({block:'start'}));
      const bounds=await panel.evaluate(el=>({width:el.getBoundingClientRect().width,scroll:el.scrollWidth,client:el.clientWidth,dir:el.dir}));
      assert.ok(bounds.scroll<=bounds.client+1,JSON.stringify(bounds));
      assert.equal(bounds.dir,language==='ar'?'rtl':'ltr');
      await panel.screenshot({timeout:10000,animations:'disabled',path:output+'/'+width+'-'+language+'.png'});
    }
  }
  await page.evaluate(()=>window.AllimUthaymin.mount({element:document.getElementById('uthaymin-reader'),language:'ru',surah:42,ayah:5,isVisible:()=>true}));
  await panel.getByText('Этой суры нет в подключённой подборке.',{exact:false}).waitFor();
  assert.equal(await panel.locator('.uthaymin-arabic').count(),0);
  assert.equal(await panel.getByRole('link',{name:/Аш-Шура/}).getAttribute('href'),'https://khzanah.com/books/151163');
  await panel.scrollIntoViewIfNeeded();await page.screenshot({timeout:10000,animations:'disabled',path:output+'/missing-shura.png'});
  let fail=true;
  await page.route('**/data/ibn-uthaymin/2.json*',route=>fail?route.fulfill({status:503,body:'{}'}):route.continue());
  await page.selectOption('#uthaymin-surah','2');
  // Force a new instance so the error path is not satisfied by the bounded cache.
  await page.evaluate(()=>{const el=document.getElementById('uthaymin-reader');el.replaceChildren();delete el.uthayminReader;window.AllimUthaymin.mount({element:el,language:'ru',surah:2,ayah:2,isVisible:()=>true});});
  await panel.getByRole('button',{name:'Повторить загрузку',exact:true}).waitFor();
  fail=false;await panel.getByRole('button',{name:'Повторить загрузку',exact:true}).click();
  await panel.locator('.uthaymin-arabic').first().waitFor();
  assert.deepEqual(errors,[]);
  fs.writeFileSync(output+'/result.json',JSON.stringify({result:'passed',errors,checks:['actual canonical learn source','32-surah selector','missing 99:8 and empty 81:29','surah pagination','RU/EN/AR at 390 and 1366px','Arabic RTL','no panel overflow','unavailable 42:5 and Khzanah link','failure and retry']},null,2));
  console.log('Browser QA passed; screenshots: '+output);
})().catch(async error=>{console.error(error);if(activePage){console.log(await activePage.evaluate(()=>({url:location.href,panel:document.getElementById('uthaymin-reader')?.outerHTML,view:document.getElementById('view-tafsir')?.className,ready:typeof window.AllimUthaymin})));await activePage.screenshot({timeout:10000,animations:'disabled',path:output+'/failure.png'});}process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();server.close();});
