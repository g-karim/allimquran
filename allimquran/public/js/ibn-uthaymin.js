(function (root) {
  "use strict";
  const VERSION = "2026-08-10";
  const SURAH_NAMES = {1:"الفاتحة",2:"البقرة",49:"الحجرات",50:"ق",52:"الطور",53:"النجم",54:"القمر",55:"الرحمن",56:"الواقعة",57:"الحديد",78:"النبأ",79:"النازعات",80:"عبس",81:"التكوير",82:"الانفطار",83:"المطففين",84:"الانشقاق",85:"البروج",86:"الطارق",87:"الأعلى",88:"الغاشية",89:"الفجر",90:"البلد",91:"الشمس",92:"الليل",93:"الضحى",94:"الشرح",95:"التين",96:"العلق",97:"القدر",98:"البينة",99:"الزلزلة"};
  const COUNTS = {1:7,2:286,49:18,50:45,52:49,53:62,54:55,55:78,56:96,57:29,78:40,79:46,80:42,81:29,82:19,83:36,84:25,85:22,86:17,87:19,88:26,89:30,90:20,91:15,92:21,93:11,94:8,95:8,96:19,97:5,98:8,99:8};
  const COPY = {
    ru: {title:"Ибн Усаймин — доступные толкования", note:"Арабский оригинал: 1 154 записей для 32 сур. Это неполная подборка: отдельный текст есть не для каждого аята. Перевод не включён.", surah:"Доступные суры", ayah:"Аят", scope:"Читать", verse:"Выбранный аят", chapter:"Материалы суры", previous:"Назад", next:"Далее", retry:"Повторить загрузку", loading:"Загружаем арабский оригинал…", ready:"Записи источника", missing:"В этой версии нет отдельной записи для этого аята. Можно прочитать материалы суры.", absent:"Этой суры нет в подключённой подборке. Выберите доступную суру или откройте другие толкования ниже.", error:"Не удалось загрузить текст. Повторите загрузку или откройте источник.", all:"Читать материалы суры", source:"Источник: Quranpedia", anchor:"Привязка источника", catalog:"Другие толкования Ибн Усаймина ↗", shura:"Аш-Шура: полная книга в «Хазана» ↗", outside:"Внешние источники; их тексты не входят в эту подборку.", version:"Версия источника", unavailable:"Выбранная сура", author:"Мухаммад ибн Салих аль-Усаймин", page:"Страница", volume:"Том"},
    en: {title:"Ibn Uthaymin — available commentary", note:"Arabic original: 1,154 entries across 32 surahs. This is a partial collection; not every verse has a separate entry. No translation is included.", surah:"Available surahs", ayah:"Ayah", scope:"Read", verse:"Selected ayah", chapter:"Surah materials", previous:"Previous", next:"Next", retry:"Reload text", loading:"Loading the Arabic original…", ready:"Source entries", missing:"This edition has no separate entry for this ayah. You can read the surah materials.", absent:"This surah is not in the bundled collection. Choose an available surah or open other commentaries below.", error:"The text could not load. Retry or open the source.", all:"Read surah materials", source:"Source: Quranpedia", anchor:"Source anchor", catalog:"Other Ibn Uthaymin commentaries ↗", shura:"Ash-Shura: full book on Khzanah ↗", outside:"External sources; their texts are not included in this collection.", version:"Source version", unavailable:"Selected surah", author:"Muhammad ibn Salih al-Uthaymin", page:"Page", volume:"Volume"},
    ar: {title:"تفسير ابن عثيمين — المواد المتاحة", note:"النص العربي الأصلي: ١١٥٤ مادة في ٣٢ سورة. هذه مجموعة غير مكتملة، ولا توجد مادة مستقلة لكل آية. لا تتضمن ترجمة.", surah:"السور المتاحة", ayah:"الآية", scope:"القراءة", verse:"الآية المختارة", chapter:"مواد السورة", previous:"السابق", next:"التالي", retry:"إعادة تحميل النص", loading:"جارٍ تحميل النص الأصلي…", ready:"مواد المصدر", missing:"لا توجد في هذه النسخة مادة مستقلة للآية المختارة. يمكنك قراءة مواد السورة.", absent:"هذه السورة غير متاحة في المجموعة المضافة. اختر سورة متاحة أو افتح التفاسير الأخرى أدناه.", error:"تعذّر تحميل النص. أعد المحاولة أو افتح المصدر.", all:"قراءة مواد السورة", source:"المصدر: الموسوعة القرآنية", anchor:"ربط المصدر بالآية", catalog:"تفاسير أخرى لابن عثيمين ↗", shura:"الشورى: الكتاب كاملًا في الخزانة ↗", outside:"مصادر خارجية؛ نصوصها غير مضمّنة في هذه المجموعة.", version:"نسخة المصدر", unavailable:"السورة المختارة", author:"محمد بن صالح العثيمين", page:"الصفحة", volume:"الجزء"}
  };

  function validate(data, surah) {
    if (!data || data.schema !== 1 || data.book !== 27804 || data.surah !== surah || data.version !== VERSION ||
        !COUNTS[surah] || !Array.isArray(data.entries) || !data.entries.length || data.entries.length > COUNTS[surah]) throw new Error("Invalid source");
    let previous = 0;
    for (const entry of data.entries) {
      if (!Number.isInteger(entry.ayah) || entry.ayah <= previous || entry.ayah > COUNTS[surah] || !Array.isArray(entry.passages) || !entry.passages.length) throw new Error("Invalid anchor");
      previous = entry.ayah;
      for (const passage of entry.passages) {
        if (typeof passage.text !== "string" || !passage.text.trim() || typeof passage.part !== "string" ||
            !(passage.page === null || (Number.isInteger(passage.page) && passage.page > 0))) throw new Error("Invalid passage");
      }
    }
    return data;
  }
  function select(data, ayah, scope) {
    return data.entries.filter(entry => scope === "surah" || entry.ayah === ayah)
      .flatMap(entry => entry.passages.map(passage => ({...passage, anchor:entry.ayah})));
  }
  class Loader {
    constructor(fetcher) { this.fetcher = fetcher; this.cache = new Map(); this.sequence = 0; }
    cancel() { this.sequence++; if (this.controller) this.controller.abort(); }
    async load(surah, force) {
      this.cancel();
      const request = this.sequence;
      if (!COUNTS[surah]) return null;
      if (force) this.cache.delete(surah);
      if (this.cache.has(surah)) return this.cache.get(surah);
      const controller = new AbortController(); this.controller = controller;
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const response = await this.fetcher("/assets/allimquran/data/ibn-uthaymin/" + surah + ".json?v=" + VERSION,
          {signal:controller.signal, cache:force ? "reload" : "default"});
        if (!response.ok) throw new Error("Source unavailable");
        const data = validate(await response.json(), surah);
        if (request !== this.sequence) return null;
        this.cache.set(surah, data);
        if (this.cache.size > 3) this.cache.delete(this.cache.keys().next().value);
        return data;
      } catch (error) {
        if (request !== this.sequence) return null;
        throw error;
      } finally { clearTimeout(timer); }
    }
  }

  function create(host) {
    const make = (tag, cls) => {const node = root.document.createElement(tag); if (cls) node.className = cls; return node;};
    const title = make("h3"), author = make("p", "uthaymin-meta"), note = make("p"), controls = make("div", "uthaymin-controls");
    title.id = "uthaymin-title"; host.setAttribute("aria-labelledby", title.id);
    const picker = (id) => {const label = make("label"), text = make("span"), input = make("select"); input.id = id; label.append(text,input); controls.append(label); return {text,input};};
    const surahSelect = picker("uthaymin-surah"), ayahSelect = picker("uthaymin-ayah"), scopeSelect = picker("uthaymin-scope");
    const status = make("p", "uthaymin-status"), content = make("div", "uthaymin-content"), all = make("button"), retry = make("button");
    status.setAttribute("role","status"); status.setAttribute("aria-live","polite");
    content.setAttribute("role","region"); content.setAttribute("aria-labelledby",title.id); content.tabIndex = 0;
    const nav = make("div", "uthaymin-nav"), previous = make("button"), range = make("span"), next = make("button"); range.dir = "ltr";
    for (const button of [all,retry,previous,next]) button.type = "button";
    nav.append(previous,range,next);
    const links = make("div", "uthaymin-links"), source = make("a"), catalog = make("a"), shura = make("a"), outside = make("p", "uthaymin-meta"), version = make("p", "uthaymin-meta");
    catalog.href = "https://tafsir.app/ibn-uthaymeen";
    shura.href = "https://khzanah.com/books/151163";
    for (const link of [source,catalog,shura]) { link.target = "_blank"; link.rel = "noopener noreferrer"; links.append(link); }
    host.append(title,author,note,controls,status,all,retry,content,nav,links,outside,version);
    const loader = new Loader(root.fetch.bind(root));
    let language = "ru", surah = 2, ayah = 2, scope = "ayah", start = 0, data = null, sequence = 0, lastGlobal = "", visible = () => true;
    let state = "loading";
    const t = key => COPY[language][key];
    function options(input, values, value) {
      input.replaceChildren();
      for (const [id,label] of values) {const option = make("option"); option.value = id; option.textContent = label; input.append(option);}
      input.value = value;
    }
    function labels() {
      host.lang = language; host.dir = language === "ar" ? "rtl" : "ltr";
      title.textContent = t("title"); author.textContent = t("author"); note.textContent = t("note");
      surahSelect.text.textContent = t("surah"); ayahSelect.text.textContent = t("ayah"); scopeSelect.text.textContent = t("scope");
      const chapters = Object.entries(SURAH_NAMES).map(([id,name]) => [id, id + " · " + name]);
      if (!COUNTS[surah]) chapters.unshift([surah,t("unavailable") + " " + surah]);
      options(surahSelect.input,chapters,surah);
      options(ayahSelect.input,Array.from({length:COUNTS[surah] || ayah},(_,i) => [i+1,String(i+1)]),ayah);
      ayahSelect.input.disabled = !COUNTS[surah] || scope === "surah";
      options(scopeSelect.input,[["ayah",t("verse")],["surah",t("chapter")]],scope);
      all.textContent = t("all"); retry.textContent = t("retry"); previous.textContent = t("previous"); next.textContent = t("next");
      source.textContent = t("source") + " ↗"; catalog.textContent = t("catalog"); shura.textContent = t("shura"); outside.textContent = t("outside");
      source.href = "https://quranpedia.net/book/27804";
      version.textContent = "Quranpedia · " + t("version") + " " + VERSION;
    }
    function draw() {
      labels(); content.replaceChildren();
      const passages = data ? select(data,ayah,scope) : [];
      if (data) state = passages.length ? "ready" : "missing";
      content.setAttribute("aria-busy",String(state === "loading"));
      status.textContent = t(state) + " · " + surah + (scope === "ayah" ? ":" + ayah : "");
      all.hidden = state !== "missing"; retry.hidden = state !== "error";
      nav.hidden = passages.length <= 4;
      start = Math.floor(Math.max(0,Math.min(start,passages.length - 1))/4)*4;
      previous.disabled = start === 0; next.disabled = start + 4 >= passages.length;
      range.textContent = passages.length ? (start+1) + "–" + Math.min(start+4,passages.length) + " / " + passages.length : "";
      for (const passage of passages.slice(start,start+4)) {
        const article = make("article"), reference = make("p", "uthaymin-meta"), text = make("p", "uthaymin-arabic");
        reference.textContent = t("anchor") + " " + surah + ":" + passage.anchor;
        if (passage.page !== null) reference.textContent += " · " + t("volume") + " " + passage.part + " · " + t("page") + " " + passage.page;
        text.lang = "ar"; text.dir = "rtl"; text.textContent = passage.text;
        article.append(reference,text); content.append(article);
      }
    }
    async function read(force) {
      const request = ++sequence;
      data = null; start = 0; state = COUNTS[surah] ? "loading" : "absent"; draw();
      try {
        const result = await loader.load(surah,force);
        if (request !== sequence || !visible()) return;
        data = result; draw();
      } catch (_) {if (request === sequence && visible()) {state = "error"; draw();}}
    }
    surahSelect.input.addEventListener("change",() => {surah = Number(surahSelect.input.value); ayah = 1; read();});
    ayahSelect.input.addEventListener("change",() => {ayah = Number(ayahSelect.input.value); start = 0; draw();});
    scopeSelect.input.addEventListener("change",() => {scope = scopeSelect.input.value; start = 0; draw();});
    all.addEventListener("click",() => {scope = "surah"; start = 0; draw();});
    retry.addEventListener("click",() => read(true));
    previous.addEventListener("click",() => {start -= 4; draw(); content.scrollTop = 0;});
    next.addEventListener("click",() => {start += 4; draw(); content.scrollTop = 0;});
    return {update(opts) {
      language = COPY[opts.language] ? opts.language : "ru"; visible = opts.isVisible;
      const reference = opts.surah + ":" + opts.ayah;
      if (reference !== lastGlobal) {lastGlobal = reference; surah = opts.surah; ayah = opts.ayah; scope = "ayah"; data = null;}
      if (!visible()) {loader.cancel(); sequence++; return;}
      if (!data) read(); else draw();
    }};
  }
  function mount(opts) {
    if (!opts.element || !Number.isInteger(opts.surah) || opts.surah < 1 || opts.surah > 114 || !Number.isInteger(opts.ayah) || opts.ayah < 1 || opts.ayah > 286) return;
    if (!opts.element.uthayminReader && !opts.isVisible()) return;
    if (!opts.element.uthayminReader) opts.element.uthayminReader = create(opts.element);
    opts.element.uthayminReader.update(opts);
  }
  root.AllimUthaymin = {mount};
  if (typeof module !== "undefined") module.exports = {Loader,validate,select,SURAH_NAMES,COUNTS,COPY,VERSION};
})(typeof window !== "undefined" ? window : globalThis);
