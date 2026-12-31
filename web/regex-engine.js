// 由 scripts/generate-regex.js 產生，請勿手改。來源 https://github.com/Hsiung-Shao/exile-appraiser 53b4f7db2535（MIT，授權全文見 third-party-notices.txt）。
"use strict";
var RegexEngine = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __defNormalProp = (obj, key, value2) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value: value2 }) : obj[key] = value2;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var __publicField = (obj, key, value2) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value2);

  // ../../../tmp/ref/exile-appraiser/regex/src/index.ts
  var index_exports = {};
  __export(index_exports, {
    BOOKMARK_PACK_KIND: () => BOOKMARK_PACK_KIND,
    BOOKMARK_PACK_VERSION: () => BOOKMARK_PACK_VERSION,
    CONDITION_SECTIONS: () => CONDITION_SECTIONS,
    CUSTOM_BOOKMARK_LIMIT: () => CUSTOM_BOOKMARK_LIMIT,
    CUSTOM_BOOKMARK_PAGE: () => CUSTOM_BOOKMARK_PAGE,
    Corpus: () => Corpus,
    FOLDER_NAME_MAX: () => FOLDER_NAME_MAX,
    ITEM_MOD_CATEGORIES: () => ITEM_MOD_CATEGORIES,
    ITEM_MOD_PAGE_IDS: () => ITEM_MOD_PAGE_IDS,
    MAX_ANCHOR_TEXT: () => MAX_ANCHOR_TEXT,
    NEED_MAX: () => NEED_MAX,
    NUMERIC_LABEL_KEYS: () => NUMERIC_LABEL_KEYS,
    PAGE_KINDS: () => PAGE_KINDS,
    RARITY_LABEL_KEYS: () => RARITY_LABEL_KEYS,
    REGEX_STATE_SCHEMA: () => REGEX_STATE_SCHEMA,
    Rng: () => Rng,
    SECTION_HOSTS: () => SECTION_HOSTS,
    SHARE_MAX_CODE_CHARS: () => SHARE_MAX_CODE_CHARS,
    SHARE_MAX_JSON_BYTES: () => SHARE_MAX_JSON_BYTES,
    SHARE_VERSION: () => SHARE_VERSION,
    VENDOR_LABEL_KEYS: () => VENDOR_LABEL_KEYS,
    addFolder: () => addFolder,
    algoEntryIndex: () => algoEntryIndex,
    algoPages: () => algoPages,
    applyKeys: () => applyKeys,
    applyPageKeys: () => applyPageKeys,
    base64url: () => base64url,
    bookmarkApplyOf: () => bookmarkApplyOf,
    bookmarkBodyOf: () => bookmarkBodyOf,
    bookmarkHotkeys: () => bookmarkHotkeys,
    bookmarkMissed: () => bookmarkMissed,
    bookmarkQuery: () => bookmarkQuery,
    buildCorpus: () => buildCorpus,
    buildItemModData: () => buildItemModData,
    canonicalBookmarkPackJson: () => canonicalBookmarkPackJson,
    charCount: () => charCount,
    charOffsets: () => charOffsets,
    collectKeys: () => collectKeys,
    combine: () => combine,
    combineOrder: () => combineOrder,
    combineSels: () => combineSels,
    condText: () => condText,
    conditionSections: () => conditionSections,
    customBookmark: () => customBookmark,
    decodeBookmarks: () => decodeBookmarks,
    decodeShare: () => decodeShare,
    defaultRegexState: () => defaultRegexState,
    defaultValue: () => defaultValue,
    deleteFolder: () => deleteFolder,
    domainMax: () => domainMax,
    enLine: () => enLine,
    encodeBookmarks: () => encodeBookmarks,
    encodeRarityChoice: () => encodeRarityChoice,
    encodeShare: () => encodeShare,
    entryHasValue: () => entryHasValue,
    entryKey: () => entryKey,
    entryLines: () => entryLines,
    entryMatches: () => entryMatches,
    entryTitle: () => entryTitle,
    escapeTerm: () => escapeTerm,
    extraLines: () => extraLines,
    filterItemMods: () => filterItemMods,
    findBookmark: () => findBookmark,
    fold: () => fold,
    folderCounts: () => folderCounts,
    folderList: () => folderList,
    fromBase64url: () => fromBase64url,
    groupBookmarks: () => groupBookmarks,
    gunzipBase64url: () => gunzipBase64url,
    gzipBase64url: () => gzipBase64url,
    hiddenPreview: () => hiddenPreview,
    hostIdOf: () => hostIdOf,
    isAlgoPage: () => isAlgoPage,
    isConditionSectionId: () => isConditionSectionId,
    isCorpusPage: () => isCorpusPage,
    isCustomBookmark: () => isCustomBookmark,
    isFolderCollapsed: () => isFolderCollapsed,
    isItemModPageId: () => isItemModPageId,
    isSectionPage: () => isSectionPage,
    isSolo: () => isSolo,
    isTierNameLine: () => isTierNameLine,
    isValuePage: () => isValuePage,
    itemGroupOf: () => itemGroupOf,
    itemModCategory: () => itemModCategory,
    itemModFragment: () => itemModFragment,
    itemModGroupCounts: () => itemModGroupCounts,
    itemModPage: () => itemModPage,
    keyOf: () => keyOf,
    labelBase: () => labelBase,
    lengthLevel: () => lengthLevel,
    lineIn: () => lineIn,
    linkColors: () => linkColors,
    linkedSockets: () => linkedSockets,
    listedPages: () => listedPages,
    mapTierFragment: () => mapTierFragment,
    mergeBookmarks: () => mergeBookmarks,
    mergeLabels: () => mergeLabels,
    mergeSels: () => mergeSels,
    migrateSections: () => migrateSections,
    migrateShareSections: () => migrateShareSections,
    moveBookmark: () => moveBookmark,
    moveBookmarkBy: () => moveBookmarkBy,
    moveFolderBy: () => moveFolderBy,
    moveFolderTo: () => moveFolderTo,
    naiveRangeRegex: () => naiveRangeRegex,
    normalizeBookmarkPack: () => normalizeBookmarkPack,
    normalizeFolderName: () => normalizeFolderName,
    normalizeFolders: () => normalizeFolders,
    normalizeLabel: () => normalizeLabel,
    normalizeRange: () => normalizeRange,
    normalizeShareState: () => normalizeShareState,
    numericKeyOf: () => numericKeyOf,
    numericPages: () => numericPages,
    otherLine: () => otherLine,
    pageAmbient: () => pageAmbient,
    pageHasT17: () => pageHasT17,
    pageKeysOf: () => pageKeysOf,
    parseBookmark: () => parseBookmark,
    parseItemModForms: () => parseItemModForms,
    parseLabels: () => parseLabels,
    parseRarityChoice: () => parseRarityChoice,
    parseRegexCatalogue: () => parseRegexCatalogue,
    parseRegexState: () => parseRegexState,
    parseStatsNdjson: () => parseStatsNdjson,
    parseTemplates: () => parseTemplates,
    picksFor: () => picksFor,
    planMerge: () => planMerge,
    propertyFragment: () => propertyFragment,
    quickBookmarks: () => quickBookmarks,
    rangeOp: () => rangeOp,
    rangeRegex: () => rangeRegex,
    rarityConditionEntry: () => rarityConditionEntry,
    rarityConditionText: () => rarityConditionText,
    rarityFragment: () => rarityFragment,
    readableRangeRegex: () => readableRangeRegex,
    regexStateSchemaOf: () => regexStateSchemaOf,
    remapAlgoValues: () => remapAlgoValues,
    renameFolder: () => renameFolder,
    resolveKeys: () => resolveKeys,
    resolveState: () => resolveState,
    resolvedValues: () => resolvedValues,
    samplePicks: () => samplePicks,
    sanitizeNeed: () => sanitizeNeed,
    sanitizeValue: () => sanitizeValue,
    savedPicksOf: () => savedPicksOf,
    sectionHostOf: () => sectionHostOf,
    sectionIdOf: () => sectionIdOf,
    sectionPageOf: () => sectionPageOf,
    sectionSummary: () => sectionSummary,
    serializeRegexState: () => serializeRegexState,
    setFolderCollapsed: () => setFolderCollapsed,
    shareStateOf: () => shareStateOf,
    socketColorCount: () => socketColorCount,
    sortBookmarks: () => sortBookmarks,
    splitValued: () => splitValued,
    strictPropertyFragment: () => strictPropertyFragment,
    toggleCorruptionIn: () => toggleCorruptionIn,
    toggleRarityIn: () => toggleRarityIn,
    valueActive: () => valueActive,
    valueFragment: () => valueFragment,
    valueUsable: () => valueUsable,
    valuesOfPage: () => valuesOfPage,
    vendorPages: () => vendorPages,
    visibleRows: () => visibleRows,
    wholeLine: () => wholeLine,
    zhLine: () => zhLine
  });

  // ../../../tmp/ref/exile-appraiser/regex/src/gen.ts
  var kMeta = '.^$*+?()[]{}|\\"!';
  var kNumChars = "0123456789.,+-";
  function hasAnyOf(s, set) {
    for (const ch of s) if (set.includes(ch)) return true;
    return false;
  }
  function isNumChar(c) {
    return c >= "0" && c <= "9" || c === "." || c === "," || c === "-" || c === "+";
  }
  function fold(s) {
    return s.replace(/[A-Z]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 32));
  }
  function charOffsets(s) {
    const off = [];
    let i = 0;
    for (const ch of s) {
      off.push(i);
      i += ch.length;
    }
    off.push(s.length);
    return off;
  }
  function charCount(s) {
    let n = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c < 56320 || c > 57343) n++;
    }
    return n;
  }
  function lessCodePoint(a, b) {
    const A = Array.from(a);
    const B = Array.from(b);
    const n = Math.min(A.length, B.length);
    for (let i = 0; i < n; i++) {
      const x = A[i].codePointAt(0);
      const y = B[i].codePointAt(0);
      if (x !== y) return x < y;
    }
    return A.length < B.length;
  }
  function prep(texts) {
    const p = { lines: [], hasNumber: false };
    for (const raw of texts ?? []) {
      const t = fold(raw);
      if (t.length === 0) continue;
      const frags = t.split("#");
      if (frags.length > 1) p.hasNumber = true;
      p.lines.push({ frags });
    }
    return p;
  }
  function tokenKey(t) {
    return `${t.head ? "^" : ""}${t.body}${t.tail ? "$" : ""}`;
  }
  function render(t) {
    return tokenKey(t);
  }
  function tokenChars(t) {
    return (t.head ? 1 : 0) + (t.tail ? 1 : 0) + charCount(t.body);
  }
  function alwaysMatchesLine(ln, t) {
    const n = ln.frags.length;
    if (t.head && t.tail) return n === 1 && ln.frags[0] === t.body;
    if (t.head) return ln.frags[0].startsWith(t.body);
    if (t.tail) return ln.frags[n - 1].endsWith(t.body);
    for (const f of ln.frags) if (f.includes(t.body)) return true;
    return false;
  }
  function atomsOf(ln) {
    if (ln.atoms) return ln.atoms;
    const a = [];
    for (let i = 0; i < ln.frags.length; i++) {
      if (i) a.push({ ch: "", wild: true });
      for (const c of ln.frags[i]) a.push({ ch: c, wild: false });
    }
    ln.atoms = a;
    return a;
  }
  function matchFrom(tok, ti, atoms, ai, toEnd) {
    if (ti === tok.length) return !toEnd || ai === atoms.length;
    if (ai === atoms.length) return false;
    if (atoms[ai].wild) {
      let k = 0;
      while (ti + k < tok.length && isNumChar(tok[ti + k])) k++;
      for (let c = 1; c <= k; c++) {
        if (matchFrom(tok, ti + c, atoms, ai + 1, toEnd)) return true;
      }
      return false;
    }
    if (tok[ti] !== atoms[ai].ch) return false;
    return matchFrom(tok, ti + 1, atoms, ai + 1, toEnd);
  }
  function mayMatchLine(ln, t) {
    if (t.body.length === 0) return true;
    const atoms = atomsOf(ln);
    const tok = Array.from(t.body);
    if (t.head) return matchFrom(tok, 0, atoms, 0, t.tail);
    for (let start = 0; start < atoms.length; start++) {
      if (matchFrom(tok, 0, atoms, start, t.tail)) return true;
    }
    return false;
  }
  function alwaysMatches(p, t) {
    for (const ln of p.lines) if (alwaysMatchesLine(ln, t)) return true;
    return false;
  }
  function mayMatch(p, t) {
    for (const ln of p.lines) if (mayMatchLine(ln, t)) return true;
    return false;
  }
  function forEachToken(p, maxChars, anchors, sink) {
    for (const ln of p.lines) {
      const nf = ln.frags.length;
      for (let fi = 0; fi < nf; fi++) {
        const f = ln.frags[fi];
        if (f.length === 0) continue;
        const off = charOffsets(f);
        const nc = off.length - 1;
        for (let a = 0; a < nc; a++) {
          for (let b = a + 1; b <= nc && b - a <= maxChars; b++) {
            const body = f.slice(off[a], off[b]);
            if (hasAnyOf(body, kMeta)) continue;
            if (body.startsWith(" ") || body.endsWith(" ")) continue;
            sink({ body, head: false, tail: false });
            if (!anchors) continue;
            const atStart = fi === 0 && a === 0;
            const atEnd = fi === nf - 1 && b === nc;
            if (atStart) sink({ body, head: true, tail: false });
            if (atEnd) sink({ body, head: false, tail: true });
            if (atStart && atEnd) sink({ body, head: true, tail: true });
          }
        }
      }
    }
  }
  function quoteIfNeeded(term) {
    return term.includes(" ") ? `"${term}"` : term;
  }
  function parseAlternation(term) {
    if (term.startsWith("!")) term = term.slice(1);
    const out = [];
    for (const part of term.split("|")) {
      if (part.length === 0) continue;
      let s = part;
      const t = { body: "", head: false, tail: false };
      if (s.startsWith("^")) {
        t.head = true;
        s = s.slice(1);
      }
      if (s.endsWith("$")) {
        t.tail = true;
        s = s.slice(0, -1);
      }
      t.body = fold(s);
      out.push(t);
    }
    return out;
  }
  function splitTerms(q) {
    const out = [];
    let cur = "";
    let inQuote = false;
    for (const c of q) {
      if (c === '"') {
        inQuote = !inQuote;
        continue;
      }
      if (c === " " && !inQuote) {
        if (cur.length) out.push(cur);
        cur = "";
        continue;
      }
      cur += c;
    }
    if (cur.length) out.push(cur);
    return out;
  }
  function cloneResult(r) {
    return { ...r, usedTokens: [...r.usedTokens], unresolved: [...r.unresolved] };
  }
  function binarySearch(arr, x) {
    let lo = 0;
    let hi = arr.length;
    while (lo < hi) {
      const mid = lo + hi >>> 1;
      if (arr[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    return lo < arr.length && arr[lo] === x;
  }
  var Corpus = class {
    constructor(entries, ambient, opt) {
      __publicField(this, "entries", []);
      __publicField(this, "prepped", []);
      /** 每項的 hidden + alts(只否決) */
      __publicField(this, "hidden", []);
      /** 每項的其他寫法(regex_gen.cpp `Impl::alts`) */
      __publicField(this, "alts", []);
      __publicField(this, "ambient", { lines: [], hasNumber: false });
      __publicField(this, "opt", { maxTokenChars: 12, anchors: true });
      /** token → 印出文字字面含它的語料(遞增) */
      __publicField(this, "index", /* @__PURE__ */ new Map());
      /** 同上,但只看 hidden;命中永不算「找到」 */
      __publicField(this, "hiddenIndex", /* @__PURE__ */ new Map());
      __publicField(this, "ambientIndex", /* @__PURE__ */ new Set());
      __publicField(this, "numbered", []);
      __publicField(this, "numberedHidden", []);
      __publicField(this, "leftTails", /* @__PURE__ */ new Set());
      __publicField(this, "rightHeads", /* @__PURE__ */ new Set());
      __publicField(this, "leftFull", /* @__PURE__ */ new Set());
      __publicField(this, "rightFull", /* @__PURE__ */ new Set());
      /** build() 的小型 memo(同一組 picks + mode 的結果只算一次;只留最近幾筆,reset 時清空) */
      __publicField(this, "buildMemo", /* @__PURE__ */ new Map());
      if (entries) this.reset(entries, ambient, opt);
    }
    /** regex_gen.cpp:379 `Empty` */
    empty() {
      return this.entries.length === 0;
    }
    /** regex_gen.cpp:380 `Size` */
    size() {
      return this.entries.length;
    }
    /** regex_gen.cpp:381 `At` */
    at(i) {
      return this.entries[i];
    }
    /** regex_gen.cpp:325 `Impl::JoinsName`:token 是否跨在稀有名稱兩個隨機字的接縫上;`^` 要整個左字、`$` 要整個右字 */
    joinsName(tok) {
      if (this.leftTails.size === 0 || this.rightHeads.size === 0) return false;
      const off = charOffsets(tok.body);
      const nc = off.length - 1;
      for (let k = 1; k < nc; k++) {
        const a = tok.body.slice(0, off[k]);
        const b = tok.body.slice(off[k]);
        if (!(tok.head ? this.leftFull.has(a) : this.leftTails.has(a))) continue;
        if (tok.tail ? this.rightFull.has(b) : this.rightHeads.has(b)) return true;
      }
      return false;
    }
    /** regex_gen.cpp `Impl::CoversAlts`:命中第 e 項印出文字的 token,是否也一定命中它的每一種其他寫法 */
    coversAlts(e, tok) {
      for (const ln of this.alts[e].lines) if (!alwaysMatchesLine(ln, tok)) return false;
      return true;
    }
    /**
     * regex_gen.cpp:347 `Impl::Safe`:六條否決,順序照 C++:
     *   ① 可見命中有未勾 ② ambient 索引 ③ hidden 索引命中未勾 ④ 名稱接縫
     *   ⑤ 不含數值字元 → 安全(字面索引已完整)⑥ 寬鬆比對:numbered 可見 → ambient(有數值時)→ numberedHidden
     */
    safe(tok, key, hits, isSelected) {
      for (const h of hits) if (!isSelected[h]) return false;
      if (this.ambientIndex.has(key)) return false;
      const hi = this.hiddenIndex.get(key);
      if (hi) {
        for (const h of hi) if (!isSelected[h]) return false;
      }
      if (this.joinsName(tok)) return false;
      if (!hasAnyOf(tok.body, kNumChars)) return true;
      for (const i of this.numbered) {
        if (isSelected[i]) continue;
        if (binarySearch(hits, i)) continue;
        if (mayMatch(this.prepped[i], tok)) return false;
      }
      if (this.ambient.hasNumber && mayMatch(this.ambient, tok)) return false;
      for (const i of this.numberedHidden) {
        if (isSelected[i]) continue;
        if (mayMatch(this.hidden[i], tok)) return false;
      }
      return true;
    }
    /** regex_gen.cpp:383 `Corpus::Reset`:建三份索引(可見 / 隱藏 / ambient)與名稱接縫集合 */
    reset(entries, ambient = {}, opt = {}) {
      this.entries = entries;
      this.opt = {
        maxTokenChars: Math.max(1, opt.maxTokenChars ?? 12),
        anchors: opt.anchors ?? true
      };
      this.buildMemo = /* @__PURE__ */ new Map();
      this.prepped = [];
      this.hidden = [];
      this.alts = [];
      this.index = /* @__PURE__ */ new Map();
      this.hiddenIndex = /* @__PURE__ */ new Map();
      this.ambientIndex = /* @__PURE__ */ new Set();
      this.numbered = [];
      this.numberedHidden = [];
      this.leftTails = /* @__PURE__ */ new Set();
      this.rightHeads = /* @__PURE__ */ new Set();
      this.leftFull = /* @__PURE__ */ new Set();
      this.rightFull = /* @__PURE__ */ new Set();
      for (const e of entries) {
        this.prepped.push(prep(e.texts));
        this.hidden.push(prep(e.alts?.length ? [...e.hidden ?? [], ...e.alts] : e.hidden));
        this.alts.push(prep(e.alts));
      }
      const { maxTokenChars, anchors } = this.opt;
      for (let i = 0; i < this.prepped.length; i++) {
        if (this.prepped[i].hasNumber) this.numbered.push(i);
        const seen = /* @__PURE__ */ new Set();
        forEachToken(this.prepped[i], maxTokenChars, anchors, (t) => {
          const k = tokenKey(t);
          if (seen.has(k)) return;
          seen.add(k);
          const v = this.index.get(k);
          if (v) v.push(i);
          else this.index.set(k, [i]);
        });
      }
      for (let i = 0; i < this.hidden.length; i++) {
        if (this.hidden[i].hasNumber) this.numberedHidden.push(i);
        const seenHidden = /* @__PURE__ */ new Set();
        forEachToken(this.hidden[i], maxTokenChars, anchors, (t) => {
          const k = tokenKey(t);
          if (!this.index.has(k) || seenHidden.has(k)) return;
          seenHidden.add(k);
          const v = this.hiddenIndex.get(k);
          if (v) v.push(i);
          else this.hiddenIndex.set(k, [i]);
        });
      }
      this.ambient = prep(ambient.lines);
      forEachToken(this.ambient, maxTokenChars, anchors, (t) => {
        this.ambientIndex.add(tokenKey(t));
      });
      const sides = (words, left) => {
        for (const raw of words ?? []) {
          const s = fold(raw);
          if (s.length === 0) continue;
          (left ? this.leftFull : this.rightFull).add(s);
          const off = charOffsets(s);
          const nc = off.length - 1;
          for (let k = 1; k <= nc && k <= maxTokenChars; k++) {
            if (left) this.leftTails.add(s.slice(off[nc - k]));
            else this.rightHeads.add(s.slice(0, off[k]));
          }
        }
      };
      sides(ambient.nameLeft, true);
      sides(ambient.nameRight, false);
    }
    /**
     * 本專案自加(GitHub issue #226):同一條詞綴的兩種寫法只差中間幾個字(「額外變動詞綴」/「額外隨機詞綴」),
     * 沒有一個片段同時命中 → 每種寫法各挑一個最短的,以「|」合成一段。任一種寫法挑不到就回 null(照舊算無法單獨指定)。
     */
    altPair(s, cands, isSelected) {
      if (this.alts[s].lines.length === 0) return null;
      const better = (a, b) => !b || a.cost < b.cost || a.cost === b.cost && lessCodePoint(a.rendered, b.rendered);
      let own = null;
      for (const c of cands) if (c.hits.length === 1 && c.hits[0] === s && !c.hiddenHits?.some((h) => h !== s && !isSelected[h]) && better(c, own)) own = c;
      if (!own) return null;
      const picked = [own];
      for (const ln of this.alts[s].lines) {
        if (picked.some((c) => alwaysMatchesLine(ln, c.tok))) continue;
        let best = null;
        forEachToken({ lines: [ln], hasNumber: this.alts[s].hasNumber }, this.opt.maxTokenChars, this.opt.anchors, (t) => {
          const key = tokenKey(t);
          const c = { tok: t, rendered: render(t), hits: this.index.get(key) ?? [], hiddenHits: null, cost: tokenChars(t) + 1 };
          if (!better(c, best) || !alwaysMatchesLine(ln, t) || !this.safe(t, key, c.hits, isSelected)) return;
          if (this.hidden.some((h, i) => i !== s && !isSelected[i] && mayMatch(h, t))) return;
          best = c;
        });
        if (!best) return null;
        picked.push(best);
      }
      return picked.map((c) => c.rendered).join("|");
    }
    /**
     * regex_gen.cpp:445 `Corpus::Build`。
     * any/none:貪婪加權集合覆蓋,分數 = 新覆蓋勾選數 ÷ (字數+1),平手先字數再碼點序;
     * all:每項一段,只命中自己(可見命中恰為自己、hidden 命中只能是自己)。
     */
    build(selected, mode) {
      const r = { query: "", length: 0, usedTokens: [], unresolved: [], exact: true };
      const n = this.entries.length;
      if (selected.length === 0 || n === 0) return r;
      const isSelected = new Array(n).fill(false);
      const picks = [];
      for (const i of selected) {
        if (!Number.isInteger(i) || i < 0 || i >= n || isSelected[i]) continue;
        isSelected[i] = true;
        picks.push(i);
      }
      picks.sort((a, b) => a - b);
      if (picks.length === 0) return r;
      const memoKey = `${mode}|${picks.join(",")}`;
      const memo = this.buildMemo.get(memoKey);
      if (memo) return cloneResult(memo);
      const out = this.buildUncached(picks, isSelected, mode);
      this.buildMemo.set(memoKey, out);
      if (this.buildMemo.size > 8) this.buildMemo.delete(this.buildMemo.keys().next().value);
      return cloneResult(out);
    }
    buildUncached(picks, isSelected, mode) {
      const r = { query: "", length: 0, usedTokens: [], unresolved: [], exact: true };
      const n = this.entries.length;
      const { maxTokenChars, anchors } = this.opt;
      const proposed = /* @__PURE__ */ new Set();
      const cands = [];
      for (const s of picks) {
        forEachToken(this.prepped[s], maxTokenChars, anchors, (t) => {
          const key = tokenKey(t);
          if (proposed.has(key)) return;
          proposed.add(key);
          const hits = this.index.get(key);
          if (!hits) return;
          if (!this.safe(t, key, hits, isSelected)) return;
          cands.push({ tok: t, rendered: render(t), hits, hiddenHits: this.hiddenIndex.get(key) ?? null, cost: tokenChars(t) + 1 });
        });
      }
      if (mode === "all") {
        for (const s of picks) {
          let best = null;
          for (const c of cands) {
            if (c.hits.length !== 1 || c.hits[0] !== s) continue;
            if (!this.coversAlts(s, c.tok)) continue;
            if (c.hiddenHits && c.hiddenHits.some((h) => h !== s)) continue;
            if (!best || c.cost < best.cost || c.cost === best.cost && lessCodePoint(c.rendered, best.rendered)) best = c;
          }
          const text = best?.rendered ?? this.altPair(s, cands, isSelected.map((_, i) => i === s));
          if (text) r.usedTokens.push(text);
          else r.unresolved.push(s);
        }
        r.query = r.usedTokens.map(quoteIfNeeded).join(" ");
      } else {
        const done = new Array(n).fill(false);
        let left = picks.length;
        while (left > 0) {
          let best = null;
          let bestScore = 0;
          for (const c of cands) {
            let fresh = 0;
            for (const h of c.hits) if (isSelected[h] && !done[h] && this.coversAlts(h, c.tok)) fresh++;
            if (fresh === 0) continue;
            const score = fresh / c.cost;
            if (!best || score > bestScore || score === bestScore && (c.cost < best.cost || c.cost === best.cost && lessCodePoint(c.rendered, best.rendered))) {
              best = c;
              bestScore = score;
            }
          }
          if (!best) break;
          r.usedTokens.push(best.rendered);
          for (const h of best.hits) {
            if (isSelected[h] && !done[h] && this.coversAlts(h, best.tok)) {
              done[h] = true;
              left--;
            }
          }
        }
        for (const s of picks) {
          if (done[s]) continue;
          const pair = this.altPair(s, cands, isSelected);
          if (pair) r.usedTokens.push(pair);
          else r.unresolved.push(s);
        }
        const alt = r.usedTokens.join("|");
        if (alt.length) r.query = `"${mode === "none" ? "!" : ""}${alt}"`;
      }
      r.length = charCount(r.query);
      r.exact = r.unresolved.length === 0;
      return r;
    }
    /**
     * regex_gen.cpp:554 `Corpus::Verify`:重新讀「要貼進遊戲的字串」算它選到什麼。
     * definite 只看可見文字(判漏),possible 看可見 + hidden(判多);ambient / 名稱接縫另列。
     */
    verify(selected, query) {
      const n = this.entries.length;
      const chk = { ok: false, missing: [], extra: [], ambient: [] };
      const want = new Array(n).fill(false);
      for (const i of selected) if (Number.isInteger(i) && i >= 0 && i < n) want[i] = true;
      const terms = splitTerms(query);
      if (terms.length === 0) {
        for (let i = 0; i < n; i++) if (want[i]) chk.missing.push(i);
        chk.ok = chk.missing.length === 0;
        return chk;
      }
      const definite = new Array(n).fill(false);
      const possible = new Array(n).fill(false);
      for (const term of terms) {
        const alts = parseAlternation(term);
        for (let e = 0; e < n; e++) {
          let found = false;
          for (const t of alts) {
            if (alwaysMatches(this.prepped[e], t)) found = true;
            if (mayMatch(this.prepped[e], t) || mayMatch(this.hidden[e], t)) possible[e] = true;
          }
          if (found) {
            for (const ln of this.alts[e].lines) {
              if (!alts.some((t) => alwaysMatchesLine(ln, t))) {
                found = false;
                break;
              }
            }
          }
          if (found) definite[e] = true;
        }
        for (const t of alts) {
          if (mayMatch(this.ambient, t) || this.joinsName(t)) chk.ambient.push(render(t));
        }
      }
      for (let e = 0; e < n; e++) {
        if (want[e] && !definite[e]) chk.missing.push(e);
        if (!want[e] && possible[e]) chk.extra.push(e);
      }
      chk.ok = chk.missing.length === 0 && chk.extra.length === 0 && chk.ambient.length === 0;
      return chk;
    }
  };

  // ../../../tmp/ref/exile-appraiser/regex/src/data.ts
  var PAGE_KINDS = ["mods", "names", "numeric", "sockets"];
  function isCorpusPage(p) {
    return p.kind === void 0 || p.kind === "mods" || p.kind === "names";
  }
  function isObj(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v);
  }
  function stringArray(j, key) {
    const v = j[key];
    if (!Array.isArray(v)) return [];
    return v.filter((x) => typeof x === "string");
  }
  function nestedStringArray(j, key, sub) {
    const v = j[key];
    return isObj(v) ? stringArray(v, sub) : [];
  }
  function value(j, key, def) {
    if (!(key in j) || j[key] === null) return def;
    const v = j[key];
    if (typeof def === "number" ? typeof v !== "number" : typeof v !== typeof def) {
      throw new Error(`欄位 ${key} 型別不符(期望 ${typeof def},實際 ${typeof v})`);
    }
    return typeof def === "number" ? Math.trunc(v) : v;
  }
  var TABLET_ALT_LINES = {
    TowerMapAdditionalModifier: "地圖有#個額外隨機詞綴"
  };
  function parseRegexCatalogue(input, game) {
    const doc = typeof input === "string" ? JSON.parse(input) : input;
    if (!isObj(doc)) throw new Error(`regex_${game}.json 不是 JSON 物件`);
    const pagesRaw = doc.pages;
    if (!Array.isArray(pagesRaw)) throw new Error(`regex_${game}.json 缺少 pages 陣列`);
    const pages = [];
    for (const p of pagesRaw) {
      if (!isObj(p)) continue;
      const page = {
        game,
        id: value(p, "id", ""),
        kind: pageKind(value(p, "kind", "mods")),
        title: value(p, "title", ""),
        titleEn: value(p, "titleEn", ""),
        note: value(p, "note", ""),
        limit: value(p, "limit", 250),
        groups: stringArray(p, "groups"),
        groupsEn: stringArray(p, "groupsEn"),
        entries: [],
        ambientZh: stringArray(p, "ambientZh"),
        ambientEn: stringArray(p, "ambientEn"),
        namePrefixZh: nestedStringArray(p, "nameWordsZh", "prefix"),
        nameSuffixZh: nestedStringArray(p, "nameWordsZh", "suffix"),
        namePrefixEn: nestedStringArray(p, "nameWordsEn", "prefix"),
        nameSuffixEn: nestedStringArray(p, "nameWordsEn", "suffix")
      };
      const entries = p.entries;
      if (!Array.isArray(entries)) continue;
      for (const e of entries) {
        if (!isObj(e)) continue;
        const d = {
          id: value(e, "id", ""),
          g: value(e, "g", 0),
          t17: value(e, "t17", false),
          affixZh: value(e, "affixZh", ""),
          zh: stringArray(e, "zh"),
          en: stringArray(e, "en"),
          hiddenZh: stringArray(e, "hiddenZh"),
          hiddenEn: stringArray(e, "hiddenEn")
        };
        const altZh = stringArray(e, "altZh");
        const altEn = stringArray(e, "altEn");
        const alt = game === "poe2" && page.id === "tablet_mods" ? TABLET_ALT_LINES[d.id] : void 0;
        if (alt && ![...d.zh, ...altZh].includes(alt)) altZh.push(alt);
        if (altZh.length) d.altZh = altZh;
        if (altEn.length) d.altEn = altEn;
        if (typeof e.key === "string" && e.key) d.key = e.key;
        if (d.zh.length === 0 && d.en.length === 0) continue;
        if (d.g < 0 || d.g >= page.groups.length) d.g = 0;
        page.entries.push(d);
      }
      if (page.entries.length) pages.push(page);
    }
    const labels = isObj(doc.labels) ? parseLabels(doc.labels) : null;
    for (const p of pages) {
      if (!PROPERTY_PAGES.has(p.id)) continue;
      p.propertyZh = propertyLines(labels?.zh);
      p.propertyEn = propertyLines(labels?.en);
    }
    return {
      game,
      schema: typeof doc.schema === "number" ? doc.schema : 0,
      source: typeof doc.source === "string" ? doc.source : "",
      pages,
      labels
    };
  }
  var PROPERTY_PAGES = /* @__PURE__ */ new Set(["map_mods", "waystone_mods"]);
  function propertyLines(labels) {
    return Object.entries(labels ?? {}).filter(([k]) => /^ItemDisplayMap(?!Tier)/.test(k)).map(([, v]) => `${v.replace(/[\s:：#]+$/u, "")}: +#%`);
  }
  function pageKind(v) {
    return PAGE_KINDS.includes(v) ? v : "mods";
  }
  function normalizeLabel(s) {
    return s.replace(/\[([^\]|]*)\|([^\]]*)\]/g, "$2").replace(/\[([^\]|]*)\]/g, "$1").replace(/\{\d+\}/g, "#");
  }
  function mergeLabels(primary, fallback) {
    if (!primary) return fallback;
    if (!fallback) return primary;
    return { zh: { ...fallback.zh, ...primary.zh }, en: { ...fallback.en, ...primary.en } };
  }
  function parseLabels(input) {
    let doc = typeof input === "string" ? JSON.parse(input) : input;
    if (isObj(doc) && isObj(doc.labels)) doc = doc.labels;
    const out = { zh: {}, en: {} };
    if (!isObj(doc)) return out;
    for (const lang of ["zh", "en"]) {
      const m = doc[lang];
      if (!isObj(m)) continue;
      for (const [k, v] of Object.entries(m)) if (typeof v === "string") out[lang][k] = normalizeLabel(v);
    }
    return out;
  }
  function entryLines(d, lang) {
    const zh = lang === "zh";
    const want = zh ? d.zh : d.en;
    const other = zh ? d.en : d.zh;
    const usedWant = want.length > 0;
    const zhSide = usedWant === zh;
    return {
      texts: usedWant ? want : other,
      hidden: zhSide ? d.hiddenZh : d.hiddenEn,
      alts: (zhSide ? d.altZh : d.altEn) ?? [],
      usedWant
    };
  }
  function pageAmbient(page, lang) {
    const zh = lang === "zh";
    return {
      lines: [...zh ? page.ambientZh : page.ambientEn, ...(zh ? page.propertyZh : page.propertyEn) ?? []],
      nameLeft: zh ? page.namePrefixZh : page.namePrefixEn,
      nameRight: zh ? page.nameSuffixZh : page.nameSuffixEn
    };
  }
  var corpusCache = /* @__PURE__ */ new WeakMap();
  function buildCorpus(page, lang, opt = {}) {
    const full = opt.hidden ?? true;
    const key = `${lang}|${full ? 1 : 0}|${opt.maxTokenChars ?? 12}|${opt.anchors ?? true ? 1 : 0}`;
    let byKey = corpusCache.get(page);
    if (!byKey) {
      byKey = /* @__PURE__ */ new Map();
      corpusCache.set(page, byKey);
    }
    const hit = byKey.get(key);
    if (hit) return hit;
    const es = page.entries.map((d) => {
      const l = entryLines(d, lang);
      return { id: d.id, texts: l.texts, hidden: full ? l.hidden : [], ...l.alts.length ? { alts: l.alts } : {} };
    });
    const c = new Corpus(es, full ? pageAmbient(page, lang) : {}, { maxTokenChars: opt.maxTokenChars, anchors: opt.anchors });
    byKey.set(key, c);
    return c;
  }
  function entryTitle(d, lang) {
    return entryLines(d, lang).texts[0] ?? d.id;
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/at-least.ts
  var AT_LEAST_MAX_TERMS = 100;
  function choose(m, k) {
    let r = 1;
    for (let i = 1; i <= Math.min(k, m - k); i++) {
      r = r * (m - i + 1) / i;
      if (r > AT_LEAST_MAX_TERMS) return Infinity;
    }
    return Math.round(r);
  }
  function atLeastGroups(frags, need) {
    const m = frags.length;
    const n = Math.min(Math.max(1, Math.trunc(need)), m);
    if (!m) return [];
    const size = m - n + 1;
    if (choose(m, size) > AT_LEAST_MAX_TERMS) return null;
    const out = [];
    const pick = (from, cur) => {
      if (cur.length === size) {
        out.push(cur);
        return;
      }
      for (let i = from; i <= m - (size - cur.length); i++) pick(i + 1, [...cur, frags[i]]);
    };
    pick(0, []);
    return out;
  }
  function soloGroups(frags, solo, need) {
    if (!solo.length) return atLeastGroups(frags, need);
    if (!frags.length) return [[...solo]];
    return atLeastGroups(frags, need)?.map((g) => [...solo, ...g]) ?? null;
  }
  var NEED_MAX = 50;
  function sanitizeNeed(v) {
    return typeof v === "number" && Number.isFinite(v) ? Math.min(NEED_MAX, Math.max(1, Math.trunc(v))) : 1;
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/sections.ts
  var SECTION_HOSTS = Object.freeze({
    map_numeric: "map_mods",
    waystone_numeric: "waystone_mods",
    vendor_bases_cond: "vendor_bases",
    tablet_mods_cond: "tablet_mods",
    item_mod_values_cond: "item_mod_values",
    item_mod_values_poe2_cond: "item_mod_values_poe2"
  });
  function sectionHostOf(pageId) {
    return Object.prototype.hasOwnProperty.call(SECTION_HOSTS, pageId) ? SECTION_HOSTS[pageId] : void 0;
  }
  function sectionIdOf(hostId) {
    for (const [sec, host] of Object.entries(SECTION_HOSTS)) if (host === hostId) return sec;
    return void 0;
  }
  function numericKeyOf(pageId) {
    return sectionHostOf(pageId) ?? pageId;
  }
  function unionKeys(a, b) {
    return [.../* @__PURE__ */ new Set([...a ?? [], ...b ?? []])];
  }
  var EQUIPMENT_PAGES = [
    "vendor_bases",
    "vendor_items",
    "vendor_items_poe2",
    "item_mod_values",
    "item_mod_values_poe2",
    "flask_mods",
    "tincture_mods",
    "flask_charm_mods",
    "gem_names",
    "magic_affixes"
  ];
  function itemGroupOf(pageId) {
    const host = numericKeyOf(pageId);
    return EQUIPMENT_PAGES.includes(host) ? "equipment" : host;
  }
  function planMerge(currentId, pickedIds) {
    const group = itemGroupOf(currentId);
    const merged = [];
    const skipped = /* @__PURE__ */ new Set();
    for (const id of pickedIds) {
      if (itemGroupOf(id) === group) merged.push(id);
      else skipped.add(numericKeyOf(id));
    }
    return { merged, skippedPages: skipped.size };
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/folders.ts
  var FOLDER_NAME_MAX = 40;
  function normalizeFolderName(name) {
    return [...name.trim().replace(/\s+/g, " ")].slice(0, FOLDER_NAME_MAX).join("");
  }
  function folderList(s, game) {
    return s.folders[game];
  }
  function folderRank(s, game, folder) {
    const list = s.folders[game];
    if (!folder) return list.length;
    const i = list.findIndex((f) => f.name === folder);
    return i < 0 ? list.length : i;
  }
  function sortBookmarks(s, game) {
    const slots = [];
    s.bookmarks.forEach((b, i) => {
      if (b.game === game) slots.push(i);
    });
    const items = slots.map((i, order) => ({ b: s.bookmarks[i], order, rank: folderRank(s, game, s.bookmarks[i].folder ?? "") }));
    const sorted = [...items].sort((a, b) => a.rank - b.rank || a.order - b.order);
    let changed = false;
    sorted.forEach((x, k) => {
      if (s.bookmarks[slots[k]] !== x.b) {
        s.bookmarks[slots[k]] = x.b;
        changed = true;
      }
    });
    return changed;
  }
  function normalizeFolders(s) {
    let changed = false;
    for (const game of ["poe1", "poe2"]) {
      const seen = /* @__PURE__ */ new Set();
      const list = [];
      for (const f of s.folders[game] ?? []) {
        const name = normalizeFolderName(f.name);
        if (!name || seen.has(name)) {
          changed = true;
          continue;
        }
        if (name !== f.name) changed = true;
        seen.add(name);
        list.push({ name, collapsed: f.collapsed === true });
      }
      for (const b of s.bookmarks) {
        if (b.game !== game) continue;
        const name = normalizeFolderName(b.folder ?? "");
        if (name !== (b.folder ?? "")) {
          changed = true;
          if (name) b.folder = name;
          else delete b.folder;
        }
        if (name && !seen.has(name)) {
          seen.add(name);
          list.push({ name, collapsed: false });
          changed = true;
        }
      }
      s.folders[game] = list;
      if (sortBookmarks(s, game)) changed = true;
    }
    return changed;
  }
  function addFolder(s, game, name) {
    const n = normalizeFolderName(name);
    if (!n) return "empty";
    if (s.folders[game].some((f) => f.name === n)) return "duplicate";
    s.folders[game] = [...s.folders[game], { name: n, collapsed: false }];
    return "ok";
  }
  function renameFolder(s, game, from, to) {
    const n = normalizeFolderName(to);
    if (!n) return "empty";
    const list = s.folders[game];
    const i = list.findIndex((f) => f.name === from);
    if (i < 0) return "missing";
    if (n === from) return "ok";
    if (list.some((f) => f.name === n)) return "duplicate";
    s.folders[game] = list.map((f, k) => k === i ? { ...f, name: n } : f);
    for (const b of s.bookmarks) if (b.game === game && b.folder === from) b.folder = n;
    return "ok";
  }
  function deleteFolder(s, game, name) {
    if (!s.folders[game].some((f) => f.name === name)) return -1;
    s.folders[game] = s.folders[game].filter((f) => f.name !== name);
    let n = 0;
    for (const b of s.bookmarks) {
      if (b.game === game && b.folder === name) {
        delete b.folder;
        n++;
      }
    }
    sortBookmarks(s, game);
    return n;
  }
  function moveFolderTo(s, game, name, to) {
    const list = [...s.folders[game]];
    const i = list.findIndex((f2) => f2.name === name);
    if (i < 0) return false;
    const j = Math.max(0, Math.min(list.length - 1, to));
    if (i === j) return false;
    const [f] = list.splice(i, 1);
    list.splice(j, 0, f);
    s.folders[game] = list;
    sortBookmarks(s, game);
    return true;
  }
  function moveFolderBy(s, game, name, delta) {
    const i = s.folders[game].findIndex((f) => f.name === name);
    if (i < 0) return false;
    return moveFolderTo(s, game, name, i + delta);
  }
  function isFolderCollapsed(s, game, folder) {
    if (!folder) return s.uncatCollapsed.includes(game);
    return s.folders[game].find((f) => f.name === folder)?.collapsed === true;
  }
  function setFolderCollapsed(s, game, folder, on) {
    if (isFolderCollapsed(s, game, folder) === on) return false;
    if (!folder) {
      s.uncatCollapsed = on ? [...s.uncatCollapsed, game] : s.uncatCollapsed.filter((g) => g !== game);
      return true;
    }
    const list = s.folders[game];
    const i = list.findIndex((f) => f.name === folder);
    if (i < 0) return false;
    s.folders[game] = list.map((f, k) => k === i ? { ...f, collapsed: on } : f);
    return true;
  }
  function moveBookmark(s, index, folder, before) {
    const b = s.bookmarks[index];
    if (!b || !b.game) return -1;
    const game = b.game;
    let target = folder;
    if (before !== void 0) {
      const anchor = s.bookmarks[before];
      if (!anchor || anchor.game !== game) return -1;
      target = anchor.folder ?? "";
    }
    if (target && !s.folders[game].some((f) => f.name === target)) return -1;
    if (before === index) return index;
    const slots = [];
    s.bookmarks.forEach((x, i) => {
      if (x.game === game) slots.push(i);
    });
    const seq = slots.map((i) => s.bookmarks[i]).filter((x) => x !== b);
    const anchorObj = before !== void 0 ? s.bookmarks[before] : null;
    if (target) b.folder = target;
    else delete b.folder;
    if (anchorObj) seq.splice(seq.indexOf(anchorObj), 0, b);
    else seq.push(b);
    seq.forEach((x, k) => {
      s.bookmarks[slots[k]] = x;
    });
    sortBookmarks(s, game);
    return s.bookmarks.indexOf(b);
  }
  function moveBookmarkBy(s, index, delta) {
    const b = s.bookmarks[index];
    if (!b || !b.game || delta === 0) return index;
    const peers = [];
    s.bookmarks.forEach((x, i) => {
      if (x.game === b.game && (x.folder ?? "") === (b.folder ?? "")) peers.push(i);
    });
    const k = peers.indexOf(index);
    const j = k + (delta < 0 ? -1 : 1);
    if (j < 0 || j >= peers.length) return index;
    const other = peers[j];
    s.bookmarks[index] = s.bookmarks[other];
    s.bookmarks[other] = b;
    return other;
  }
  function groupBookmarks(s, game, opts = {}) {
    const list = s.folders[game] ?? [];
    const byFolder = /* @__PURE__ */ new Map();
    const groups = list.map((f) => {
      const g = { folder: f.name, collapsed: f.collapsed, items: [] };
      byFolder.set(f.name, g);
      return g;
    });
    const uncat = { folder: "", collapsed: s.uncatCollapsed.includes(game), items: [] };
    s.bookmarks.forEach((b, index) => {
      if (b.game !== game) return;
      (byFolder.get(b.folder ?? "") ?? uncat).items.push({ index, b });
    });
    let out = groups;
    if (opts.skipEmpty) out = out.filter((g) => g.items.length > 0);
    if (uncat.items.length || !opts.skipEmpty) out = [...out, uncat];
    const headers = out.some((g) => g.folder !== "");
    if (!headers) {
      return { groups: out.map((g) => ({ ...g, collapsed: false })), headers };
    }
    return { groups: out, headers };
  }
  function folderCounts(s, game) {
    const m = /* @__PURE__ */ new Map();
    for (const b of s.bookmarks) {
      if (b.game !== game) continue;
      const f = b.folder ?? "";
      m.set(f, (m.get(f) ?? 0) + 1);
    }
    return m;
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/state.ts
  var REGEX_STATE_SCHEMA = 5;
  function regexStateSchemaOf(text) {
    const m = /"schema"\s*:\s*(\d+)/.exec(text);
    return m ? Number(m[1]) : 0;
  }
  function defaultRegexState() {
    return {
      game: "",
      page: "",
      mode: "any",
      need: 1,
      lang: "zh",
      bilingual: true,
      current: [],
      bookmarks: [],
      numeric: {},
      custom: [],
      excludes: [],
      outScope: "combined",
      collapsed: [],
      folders: { poe1: [], poe2: [] },
      uncatCollapsed: []
    };
  }
  function folderArray(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const f of raw) {
      if (typeof f === "string") out.push({ name: f, collapsed: false });
      else if (isObj2(f) && typeof f.name === "string") out.push({ name: f.name, collapsed: f.collapsed === true });
    }
    return out;
  }
  function numericValue(raw) {
    if (!isObj2(raw)) return null;
    const v = {};
    if (typeof raw.min === "number" && Number.isFinite(raw.min)) v.min = Math.trunc(raw.min);
    if (typeof raw.max === "number" && Number.isFinite(raw.max)) v.max = Math.trunc(raw.max);
    if (typeof raw.choice === "string") v.choice = raw.choice.slice(0, 16);
    if (raw.solo === true) v.solo = true;
    return v;
  }
  function numericMap(raw) {
    const m = {};
    if (!isObj2(raw)) return m;
    for (const [k, v] of Object.entries(raw)) {
      const x = numericValue(v);
      if (x) m[k] = x;
    }
    return m;
  }
  function isObj2(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v);
  }
  function picksFor(s, pageId) {
    let p = s.current.find((x) => x.page === pageId);
    if (!p) {
      p = { page: pageId, keys: [], alt: [] };
      s.current.push(p);
    }
    return p;
  }
  function str(j, key, def) {
    const v = j[key];
    if (v === void 0) return def;
    if (typeof v !== "string") throw new Error(`欄位 ${key} 不是字串`);
    return v;
  }
  function stringArray2(j, key) {
    const v = j[key];
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  }
  function oneOf(v, ...allowed) {
    return allowed.includes(v) ? v : allowed[0];
  }
  function gameOf(v) {
    return v === "poe1" || v === "poe2" ? v : "";
  }
  function parseBookmark(b) {
    if (!isObj2(b)) return null;
    const rec = {
      name: str(b, "name", ""),
      page: str(b, "page", ""),
      game: gameOf(str(b, "game", "")),
      mode: oneOf(str(b, "mode", "any"), "any", "all", "none"),
      lang: oneOf(str(b, "lang", "zh"), "zh", "en"),
      keys: stringArray2(b, "keys"),
      alt: stringArray2(b, "alt")
    };
    if (rec.mode === "any" && sanitizeNeed(b.need) > 1) rec.need = sanitizeNeed(b.need);
    if (isObj2(b.numeric)) rec.numeric = numericMap(b.numeric);
    const num = stringArray2(b, "num");
    if (num.length) rec.num = num;
    if (typeof b.hotkey === "string" && b.hotkey.trim()) rec.hotkey = b.hotkey.trim();
    if (typeof b.folder === "string" && b.folder.trim()) rec.folder = b.folder;
    if (!rec.name || !rec.page || rec.keys.length === 0 && !rec.num) return null;
    return rec;
  }
  function parseRegexState(text) {
    const s = defaultRegexState();
    try {
      const doc = JSON.parse(text);
      if (!isObj2(doc)) throw new Error("not an object");
      s.game = gameOf(str(doc, "game", ""));
      s.page = str(doc, "page", "");
      s.mode = oneOf(str(doc, "mode", "any"), "any", "all", "none");
      s.need = sanitizeNeed(doc.need);
      s.lang = oneOf(str(doc, "lang", "zh"), "zh", "en");
      if (doc.bilingual !== void 0) {
        if (typeof doc.bilingual !== "boolean") throw new Error("bilingual 不是布林");
        s.bilingual = doc.bilingual;
      }
      if (Array.isArray(doc.current)) {
        for (const p of doc.current) {
          if (!isObj2(p)) continue;
          const page = str(p, "page", "");
          if (!page) continue;
          const rec = { page, keys: stringArray2(p, "keys"), alt: stringArray2(p, "alt") };
          const num = stringArray2(p, "num");
          if (num.length) rec.num = num;
          s.current.push(rec);
        }
      }
      if (Array.isArray(doc.bookmarks)) {
        for (const b of doc.bookmarks) {
          const rec = parseBookmark(b);
          if (rec) s.bookmarks.push(rec);
        }
      }
      if (isObj2(doc.numeric)) {
        for (const [pid, m] of Object.entries(doc.numeric)) s.numeric[pid] = numericMap(m);
      }
      s.custom = stringArray2(doc, "custom");
      s.excludes = stringArray2(doc, "excludes");
      s.outScope = oneOf(str(doc, "outScope", "combined"), "combined", "page");
      s.collapsed = stringArray2(doc, "collapsed");
      if (isObj2(doc.folders)) {
        s.folders = { poe1: folderArray(doc.folders.poe1), poe2: folderArray(doc.folders.poe2) };
      }
      s.uncatCollapsed = stringArray2(doc, "uncatCollapsed").map(gameOf).filter((g, i, a) => g !== "" && a.indexOf(g) === i);
      migrateSections(s);
      normalizeFolders(s);
      return { ok: true, state: s };
    } catch {
      return { ok: false, state: defaultRegexState() };
    }
  }
  function migrateSections(s) {
    let changed = false;
    const kept = [];
    const moved = [];
    for (const p of s.current) {
      const host = sectionHostOf(p.page);
      if (host) {
        moved.push([host, p.keys]);
        changed = true;
      } else kept.push(p);
    }
    s.current = kept;
    for (const [host, keys] of moved) {
      if (!keys.length) continue;
      const slot = picksFor(s, host);
      slot.num = unionKeys(slot.num, keys);
    }
    for (const [sec, host] of Object.entries(SECTION_HOSTS)) {
      const m = s.numeric[sec];
      if (!m) continue;
      s.numeric[host] = { ...s.numeric[host] ?? {}, ...m };
      delete s.numeric[sec];
      changed = true;
    }
    const pageHost = sectionHostOf(s.page);
    if (pageHost) {
      s.page = pageHost;
      changed = true;
    }
    for (const b of s.bookmarks) {
      const host = sectionHostOf(b.page);
      if (!host) continue;
      b.page = host;
      b.num = [...b.keys];
      b.keys = [];
      b.alt = [];
      changed = true;
    }
    s.collapsed = s.collapsed.map((id) => sectionHostOf(id) ?? id).filter((id, i, a) => a.indexOf(id) === i);
    return changed;
  }
  function serializeRegexState(s) {
    const doc = {
      schema: REGEX_STATE_SCHEMA,
      game: s.game,
      page: s.page,
      mode: s.mode,
      ...s.need > 1 ? { need: s.need } : {},
      lang: s.lang,
      bilingual: s.bilingual,
      current: s.current.filter((p) => p.keys.length > 0 || (p.num?.length ?? 0) > 0).map((p) => ({
        page: p.page,
        keys: p.keys,
        alt: p.alt,
        ...p.num?.length ? { num: p.num } : {}
      })),
      bookmarks: s.bookmarks.map((b) => ({
        name: b.name,
        page: b.page,
        game: b.game,
        mode: b.mode,
        lang: b.lang,
        keys: b.keys,
        alt: b.alt,
        ...b.need && b.need > 1 ? { need: b.need } : {},
        ...b.numeric && Object.keys(b.numeric).length ? { numeric: b.numeric } : {},
        ...b.num?.length ? { num: b.num } : {},
        ...b.hotkey ? { hotkey: b.hotkey } : {},
        ...b.folder ? { folder: b.folder } : {}
      })),
      numeric: Object.fromEntries(Object.entries(s.numeric).filter(([, m]) => Object.keys(m).length > 0)),
      custom: s.custom,
      excludes: s.excludes,
      outScope: s.outScope,
      collapsed: s.collapsed,
      folders: {
        poe1: s.folders.poe1.map((f) => ({ name: f.name, collapsed: f.collapsed })),
        poe2: s.folders.poe2.map((f) => ({ name: f.name, collapsed: f.collapsed }))
      },
      uncatCollapsed: s.uncatCollapsed
    };
    return JSON.stringify(doc, null, "	");
  }
  function resolveKeys(keys, alt, entryKeys, entryAlt) {
    const picked = new Array(entryKeys.length).fill(false);
    let missed = 0;
    for (let k = 0; k < keys.length; k++) {
      let hit = -1;
      if (keys[k]) {
        hit = entryKeys.indexOf(keys[k]);
        const a = k < alt.length ? alt[k] : "";
        if (hit >= 0 && a) {
          const exact = entryKeys.findIndex((key, i) => key === keys[k] && entryAlt[i] === a);
          if (exact >= 0) hit = exact;
        }
      }
      if (hit < 0 && keys[k] && keys[k].includes("[")) hit = entryKeys.indexOf(normalizeLabel(keys[k]));
      if (hit < 0 && k < alt.length && alt[k]) hit = entryAlt.indexOf(alt[k]);
      if (hit >= 0) picked[hit] = true;
      else missed++;
    }
    return { picked, missed };
  }
  function keyOf(d) {
    return d.key || (d.en[0] ?? "");
  }
  function zhLine(d) {
    return d.zh[0] ?? d.en[0] ?? "";
  }
  function collectKeys(page, picked) {
    const set = new Set(picked);
    const keys = [];
    const alt = [];
    page.entries.forEach((d, i) => {
      if (!set.has(i)) return;
      keys.push(keyOf(d));
      alt.push(zhLine(d));
    });
    return { keys, alt };
  }
  function applyKeys(page, keys, alt) {
    const r = resolveKeys(keys, alt, page.entries.map(keyOf), page.entries.map(zhLine));
    const picked = [];
    r.picked.forEach((v, i) => {
      if (v) picked.push(i);
    });
    return { picked, missed: r.missed };
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/rng.ts
  var Rng = class {
    constructor(seed) {
      __publicField(this, "s");
      this.s = seed >>> 0;
    }
    next() {
      this.s = Math.imul(this.s, 1664525) + 1013904223 >>> 0;
      return this.s >>> 8;
    }
    below(n) {
      return n <= 0 ? 0 : this.next() % n;
    }
  };
  function samplePicks(seed, size, count) {
    const rng = new Rng(seed);
    const want = Math.min(size, count);
    const sel = [];
    while (sel.length < want) {
      const i = rng.below(size);
      if (!sel.includes(i)) sel.push(i);
    }
    return sel;
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/pages/types.ts
  function isAlgoPage(p) {
    return !!p && (p.kind === "numeric" || p.kind === "sockets");
  }
  function rangeOp(v) {
    if (!v) return null;
    const hasMin = typeof v.min === "number" && Number.isFinite(v.min);
    const hasMax = typeof v.max === "number" && Number.isFinite(v.max);
    if (hasMin && hasMax) return "range";
    if (hasMin) return "ge";
    if (hasMax) return "le";
    return null;
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/numeric.ts
  function domainMax(digits) {
    return Math.pow(10, digits) - 1;
  }
  function normalizeRange(r, o) {
    const top = domainMax(o.digits);
    const lo = Math.max(0, Math.ceil(r.min ?? 0));
    const hi = Math.min(top, Math.floor(r.max ?? top));
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo > hi) return null;
    return [lo, hi];
  }
  function atom(lo, hi = lo) {
    return { lo, hi, opt: false };
  }
  var D = () => atom(0, 9);
  function sameLength(a, b) {
    const n = a.length;
    if (n === 0) return [[]];
    const a0 = Number(a[0]);
    const b0 = Number(b[0]);
    const ra = a.slice(1);
    const rb = b.slice(1);
    if (a0 === b0) return sameLength(ra, rb).map((p) => [atom(a0), ...p]);
    const zeros = "0".repeat(n - 1);
    const nines = "9".repeat(n - 1);
    const out = [];
    let lo = a0;
    let hi = b0;
    if (ra !== zeros) {
      out.push(...sameLength(ra, nines).map((p) => [atom(a0), ...p]));
      lo++;
    }
    let tail = [];
    if (rb !== nines) {
      tail = sameLength(zeros, rb).map((p) => [atom(b0), ...p]);
      hi--;
    }
    if (lo <= hi) out.push([atom(lo, hi), ...Array.from({ length: n - 1 }, D)]);
    out.push(...tail);
    return out;
  }
  function renderAtom(x, any = "\\d") {
    let s;
    if (x.lo === 0 && x.hi === 9) s = any;
    else if (x.lo === x.hi) s = String(x.lo);
    else if (x.hi === x.lo + 1) s = `[${x.lo}${x.hi}]`;
    else s = `[${x.lo}-${x.hi}]`;
    return x.opt ? s + "?" : s;
  }
  function renderPattern(p, any = "\\d") {
    return p.map((x) => renderAtom(x, any)).join("");
  }
  function atomEq(x, y) {
    return x.lo === y.lo && x.hi === y.hi && x.opt === y.opt;
  }
  function patternEq(p, q) {
    return p.length === q.length && p.every((x, i) => atomEq(x, q[i]));
  }
  function mergeOptional(list) {
    const out = list.slice();
    let changed = true;
    while (changed) {
      changed = false;
      outer:
        for (let i = 0; i < out.length; i++) {
          for (let j = 0; j < out.length; j++) {
            if (i === j) continue;
            const p = out[i];
            const q = out[j];
            if (q.length !== p.length + 1 || q[0].opt) continue;
            if (!patternEq(q.slice(1), p)) continue;
            const merged = [{ ...q[0], opt: true }, ...p];
            out[i] = merged;
            out.splice(j, 1);
            changed = true;
            break outer;
          }
        }
    }
    return out;
  }
  function joinAlternatives(parts) {
    if (parts.length === 0) return "";
    if (parts.length === 1) return parts[0];
    return `(${parts.join("|")})`;
  }
  function rangeRegex(r, o) {
    const span = normalizeRange(r, o);
    if (!span) return "";
    const [lo, hi] = span;
    const pats = [];
    for (let len = 1; len <= o.digits; len++) {
      const first = len === 1 ? 0 : Math.pow(10, len - 1);
      const last = Math.pow(10, len) - 1;
      const a = Math.max(lo, first);
      const b = Math.min(hi, last);
      if (a > b) continue;
      for (const p of sameLength(String(a), String(b))) {
        if (len >= 2 && p[0].lo === 1 && p[0].hi === 9) p[0] = D();
        pats.push(p);
      }
    }
    const built = joinAlternatives(mergeOptional(pats).map((p) => renderPattern(p)));
    const naive = naiveRangeRegex(r, o);
    return naive.length < built.length ? naive : built;
  }
  var ANY = "[0-9]";
  function readableSpanPatterns(lo, hi) {
    const pats = [];
    const maxLen = String(hi).length;
    for (let len = 1; len <= maxLen; len++) {
      const first = len === 1 ? 0 : Math.pow(10, len - 1);
      const last = Math.pow(10, len) - 1;
      const a = Math.max(lo, first);
      const b = Math.min(hi, last);
      if (a > b) continue;
      pats.push(...sameLength(String(a), String(b)));
    }
    return mergeOptional(pats);
  }
  function readableRangeRegex(r, o) {
    const openTop = o.open === true && (r.max === void 0 || r.max === null);
    if (!openTop) {
      const span = normalizeRange(r, o);
      if (!span) return "";
      const built = joinAlternatives(readableSpanPatterns(span[0], span[1]).map((p) => renderPattern(p, ANY)));
      const naive = naiveRangeRegex(r, o);
      return naive.length < built.length ? naive : built;
    }
    const lo = Math.max(0, Math.ceil(r.min ?? 0));
    if (!Number.isFinite(lo)) return "";
    const n = String(lo).length;
    if (n >= 2 && lo === Math.pow(10, n - 1)) return `[1-9]${ANY}{${n - 1},}`;
    const head = readableSpanPatterns(lo, Math.pow(10, n) - 1).map((p) => renderPattern(p, ANY));
    return joinAlternatives([...head, `[1-9]${ANY}{${n},}`]);
  }
  function atLeastRegex(min) {
    const lo = Math.max(0, Math.ceil(min));
    if (!Number.isFinite(lo)) return "";
    const digits = (k) => k < 3 ? "\\d".repeat(k) : `\\d{${k}}`;
    const open = (k) => k < 3 ? `${digits(k)}+` : `\\d{${k},}`;
    const n = String(lo).length;
    if (lo === 0 || n >= 2 && lo === Math.pow(10, n - 1)) return open(n);
    const heads = sameLength(String(lo), "9".repeat(n));
    const isAny = (x) => x.lo === 0 && x.hi === 9;
    let tail = 0;
    while (tail < n - 1 && heads.every((p) => isAny(p[n - 1 - tail]))) tail++;
    return `(${[...heads.map((p) => renderPattern(p.slice(0, n - tail))), open(n + 1 - tail)].join("|")})${digits(tail)}`;
  }
  function naiveRangeRegex(r, o) {
    const span = normalizeRange(r, o);
    if (!span) return "";
    const nums = [];
    for (let n = span[0]; n <= span[1]; n++) nums.push(String(n));
    return joinAlternatives(nums);
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/pages/frag.ts
  function labelBase(label) {
    return label.replace(/#/g, "").replace(/[\s:：]+$/u, "").trim();
  }
  function propertyFragment(label, v, digits, percent, anchorStart = false) {
    const op = rangeOp(v);
    if (!op) return null;
    const re = rangeRegex({ min: op === "le" ? void 0 : v.min, max: op === "ge" ? void 0 : v.max }, { digits });
    if (!re) return null;
    const base2 = labelBase(label);
    if (!base2) return null;
    const needStart = op !== "ge" || !percent;
    const needEnd = !percent && op !== "ge";
    return `${anchorStart ? "^" : ""}${base2}${needStart ? ".*[^\\d]" : ".*"}${re}${percent ? "%" : ""}${needEnd ? "$" : ""}`;
  }
  function strictPropertyFragment(label, v, digits, percent) {
    const op = rangeOp(v);
    if (!op) return null;
    const re = readableRangeRegex({ min: op === "le" ? void 0 : v.min, max: op === "ge" ? void 0 : v.max }, { digits, open: percent });
    if (!re) return null;
    const base2 = labelBase(label);
    if (!base2) return null;
    if (percent) return `${base2}: \\+?${re}%`;
    return `${base2}[:：]? *\\+?${re}${op === "ge" ? "" : "([^0-9]|$)"}`;
  }
  function shortPropertyFragment(label, short, v, digits) {
    const op = rangeOp(v);
    const base2 = labelBase(label);
    if (!op || !base2) return null;
    const name = short && base2.endsWith(short) ? short : base2;
    if (op === "ge") return `${name}: .?${atLeastRegex(v.min)}%`;
    const re = rangeRegex({ min: op === "le" ? void 0 : v.min, max: v.max }, { digits });
    return re ? `${name}: \\+?${re}%` : null;
  }
  var TIER_NAME_FORMAT = {
    zh: { head: "階級 *", tail: "）" },
    en: { head: "Tier ", tail: "\\)" }
  };
  function isTierNameLine(line) {
    return /（階級 *#）|\(Tier #\)/i.test(line);
  }
  function mapTierFragment(v, digits, lang, hi = 0) {
    const op = rangeOp(v);
    if (!op) return null;
    let max = op === "ge" ? void 0 : v.max;
    if (op === "ge" && hi > 0 && v.min <= hi) max = hi;
    const re = rangeRegex({ min: op === "le" ? void 0 : v.min, max }, { digits });
    if (!re) return null;
    const f = TIER_NAME_FORMAT[lang];
    return `${f.head}${re}${f.tail}`;
  }
  function rarityFragment(label, value2) {
    const base2 = labelBase(label);
    const val = value2.trim();
    if (!base2 || !val) return null;
    return `${base2}[:：] *${val}`;
  }
  function wholeLine(labels) {
    const xs = [...new Set(labels.map(labelBase).filter(Boolean))];
    if (!xs.length) return null;
    return xs.length === 1 ? `^${xs[0]}$` : `^(${xs.join("|")})$`;
  }
  var SOCKET = "[rgbwa]";
  function linkedSockets(n) {
    if (!Number.isInteger(n) || n < 2 || n > 6) return null;
    if (n === 2) return `\\b${SOCKET}(-${SOCKET}){1}\\b`;
    return `(-${SOCKET}){${n - 1}}`;
  }
  function coloredLinks(n) {
    if (!Number.isInteger(n) || n < 2 || n > 6) return null;
    const f = `[rgb](-[rgb]){${n - 1}}`;
    return n === 2 ? `\\b${f}\\b` : f;
  }
  function rgbGroup(socketLabel) {
    const base2 = labelBase(socketLabel);
    if (!base2) return null;
    return `^${base2}[:：].*(?=\\S*r)(?=\\S*g)(?=\\S*b)`;
  }
  function permutations(letters) {
    const out = [];
    const sorted = [...letters].sort();
    const used = new Array(sorted.length).fill(false);
    const cur = [];
    const rec = () => {
      if (cur.length === sorted.length) {
        out.push([...cur]);
        return;
      }
      for (let i = 0; i < sorted.length; i++) {
        if (used[i]) continue;
        if (i > 0 && sorted[i] === sorted[i - 1] && !used[i - 1]) continue;
        used[i] = true;
        cur.push(sorted[i]);
        rec();
        cur.pop();
        used[i] = false;
      }
    };
    rec();
    return out;
  }
  function renderTrie(t, top) {
    if (t.next.size === 0) return "";
    const groups = /* @__PURE__ */ new Map();
    for (const [ch, sub] of t.next) {
      const s = renderTrie(sub, false);
      const g = groups.get(s);
      if (g) g.push(ch);
      else groups.set(s, [ch]);
    }
    const alts = [...groups].map(([sub, chs]) => (chs.length === 1 ? chs[0] : `[${chs.sort().join("")}]`) + sub);
    if (alts.length === 1) return alts[0];
    return top ? alts.join("|") : `(${alts.join("|")})`;
  }
  function linkColors(choice) {
    const letters = [...choice.toLowerCase()].filter((c) => "rgbw".includes(c));
    if (letters.length < 2 || letters.length > 6) return null;
    const root = { next: /* @__PURE__ */ new Map() };
    for (const p of permutations(letters)) {
      let node = root;
      const s = p.join("-");
      for (const ch of s) {
        let n = node.next.get(ch);
        if (!n) {
          n = { next: /* @__PURE__ */ new Map() };
          node.next.set(ch, n);
        }
        node = n;
      }
    }
    const t = renderTrie(root, true);
    if (letters.length > 2) return t;
    let depth = 0;
    let topBar = false;
    for (const ch of t) {
      if (ch === "(" || ch === "[") depth++;
      else if (ch === ")" || ch === "]") depth--;
      else if (ch === "|" && depth === 0) topBar = true;
    }
    return topBar ? `\\b(${t})\\b` : `\\b${t}\\b`;
  }
  function socketColorCount(label, color, n) {
    const base2 = labelBase(label);
    const c = color.toLowerCase();
    if (!base2 || !"rgbw".includes(c) || c.length !== 1 || !Number.isInteger(n) || n < 1 || n > 6) return null;
    return `^${base2}[:：]` + Array.from({ length: n }, () => `.*${c}`).join("");
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/class-term.ts
  var CLASS_TERMS = {
    "poe2/tablet_mods": { zh: "碑牌", en: "tablet" }
  };
  var TABLET_TYPES = [
    { id: "irradiated", zh: "輻照碑牌", en: "Irradiated Tablet" },
    { id: "ritual", zh: "祭祀碑牌", en: "Ritual Tablet" },
    { id: "expedition", zh: "探險碑牌", en: "Expedition Tablet" },
    { id: "delirium", zh: "譫妄碑牌", en: "Delirium Tablet" },
    { id: "breach", zh: "裂痕碑牌", en: "Breach Tablet" },
    { id: "abyss", zh: "深淵碑牌", en: "Abyss Tablet" },
    { id: "temple", zh: "神廟碑牌", en: "Temple Tablet" },
    { id: "overseer", zh: "總督碑牌", en: "Overseer Tablet" }
  ];
  function classTermOf(page, lang) {
    return CLASS_TERMS[`${page.game}/${page.id}`]?.[lang] ?? null;
  }
  function sharedClassTerm(pages, lang) {
    if (!pages.length) return null;
    const first = classTermOf(pages[0], lang);
    if (!first) return null;
    return pages.every((p) => classTermOf(p, lang) === first) ? first : null;
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/rarity.ts
  var RARITY_LABEL_KEY = "ItemDisplayStringRarity";
  var CORRUPTED_LABEL_KEY = "ItemPopupCorrupted";
  var TWICE_CORRUPTED_LABEL_KEY = "ItemPopupDoubleCorrupted";
  var RARITY_OPTIONS = [
    { id: "normal", letter: "n", key: "ItemDisplayStringNormal" },
    { id: "magic", letter: "m", key: "ItemDisplayStringMagic" },
    { id: "rare", letter: "r", key: "ItemDisplayStringRare" },
    { id: "unique", letter: "u", key: "ItemDisplayStringUnique" }
  ];
  var RARITY_LABEL_KEYS = [RARITY_LABEL_KEY, ...RARITY_OPTIONS.map((o) => o.key), CORRUPTED_LABEL_KEY];
  function parseRarityChoice(choice) {
    const c = (choice ?? "").trim();
    const legacy = RARITY_OPTIONS.find((o) => o.id === c);
    if (legacy) return { rarity: [legacy.id], corruption: "" };
    if (!/^[nmru]*(\|[uc])?$/.test(c)) return { rarity: [], corruption: "" };
    const [letters, corr = ""] = c.split("|");
    const rarity = RARITY_OPTIONS.filter((o) => letters.includes(o.letter)).map((o) => o.id);
    const corruption = corr === "u" ? "uncorrupted" : corr === "c" ? "corrupted" : "";
    return { rarity, corruption };
  }
  function encodeRarityChoice(c) {
    const letters = RARITY_OPTIONS.filter((o) => c.rarity.includes(o.id)).map((o) => o.letter).join("");
    return c.corruption ? `${letters}|${c.corruption === "uncorrupted" ? "u" : "c"}` : letters;
  }
  function toggleRarityIn(choice, id) {
    const c = parseRarityChoice(choice);
    const rarity = c.rarity.includes(id) ? c.rarity.filter((x) => x !== id) : [...c.rarity, id];
    return encodeRarityChoice({ rarity, corruption: c.corruption });
  }
  function toggleCorruptionIn(choice, corruption) {
    const c = parseRarityChoice(choice);
    return encodeRarityChoice({ rarity: c.rarity, corruption: c.corruption === corruption ? "" : corruption });
  }
  function conditionLabels(labels) {
    if (!labels) return null;
    const zh = labels.zh[RARITY_LABEL_KEY];
    const en = labels.en[RARITY_LABEL_KEY];
    const cz = labels.zh[CORRUPTED_LABEL_KEY];
    const ce = labels.en[CORRUPTED_LABEL_KEY];
    if (!zh || !en || !cz || !ce) return null;
    const rarity = [];
    for (const o of RARITY_OPTIONS) {
      const oz = labels.zh[o.key];
      const oe = labels.en[o.key];
      if (oz && oe) rarity.push({ id: o.id, zh: oz, en: oe });
    }
    if (!rarity.length) return null;
    const tz = labels.zh[TWICE_CORRUPTED_LABEL_KEY];
    const te = labels.en[TWICE_CORRUPTED_LABEL_KEY];
    return { label: { zh, en }, rarity, corrupted: { zh: cz, en: ce }, ...tz && te ? { twice: { zh: tz, en: te } } : {} };
  }
  var cps = (s) => Array.from(s);
  var lowerCp = (c) => c >= "A" && c <= "Z" ? c.toLowerCase() : c;
  var SYNTAX = '\\^$.|?*+()[]{}-! "';
  var plainCp = (c) => (c.codePointAt(0) ?? 0) > 32 && !SYNTAX.includes(c);
  function shortRarity(l, label, c, lang) {
    const base2 = cps(labelBase(label));
    if (!base2.length || !plainCp(base2[base2.length - 1])) return null;
    const firsts = [];
    const picked = [];
    for (const o of l.rarity) {
      const v = cps((lang === "zh" ? o.zh : o.en).trim());
      if (!v.length || !plainCp(v[0])) return null;
      const f = lowerCp(v[0]);
      if (firsts.includes(f)) return null;
      firsts.push(f);
      if (c.rarity.includes(o.id)) picked.push(f);
    }
    if (!picked.length) return null;
    const vals = picked.join("");
    return `${lowerCp(base2[base2.length - 1])}: ${picked.length > 1 ? `[${vals}]` : vals}`;
  }
  function shortCorrupted(label, g) {
    const base2 = cps(labelBase(label));
    const ascii = base2.every((ch) => (ch.codePointAt(0) ?? 0) < 128);
    const minLen = ascii ? 4 : 2;
    let cand = "";
    for (let k = 0; k + 1 < base2.length; k++) {
      if (!plainCp(base2[k])) return null;
      cand += lowerCp(base2[k]);
      if (k + 1 < minLen) continue;
      if (!g.hits(cand)) return cand;
    }
    return null;
  }
  function conditionTermsFor(l, c, lang, g) {
    const out = [];
    const picked = l.rarity.filter((o) => c.rarity.includes(o.id));
    if (picked.length && picked.length < l.rarity.length) {
      const label = lang === "zh" ? l.label.zh : l.label.en;
      const vals = picked.map((o) => lang === "zh" ? o.zh : o.en);
      let f = shortRarity(l, label, c, lang);
      if (f !== null && g?.hits(f)) f = null;
      if (f === null) f = vals.length === 1 ? rarityFragment(label, vals[0]) : `${labelBase(label)}[:：] *(${vals.map((x) => x.trim()).join("|")})`;
      if (f) out.push(f);
    }
    if (c.corruption) {
      const label = lang === "zh" ? l.corrupted.zh : l.corrupted.en;
      const twice = l.twice && (lang === "zh" ? l.twice.zh : l.twice.en);
      let f = null;
      if (g?.itemText && !twice) f = shortCorrupted(label, g);
      if (f === null) f = wholeLine(twice ? [label, twice] : [label]);
      if (f) out.push(c.corruption === "uncorrupted" ? `!${f}` : f);
    }
    return out.length ? out : null;
  }
  function conditionTerms(l, v, lang) {
    return conditionTermsFor(l, parseRarityChoice(v.choice), lang, null);
  }
  function rarityConditionEntry(labels, id, def, g = 0) {
    const l = conditionLabels(labels);
    if (!l) return null;
    const corruptedZh = labelBase(l.corrupted.zh);
    const corruptedEn = labelBase(l.corrupted.en);
    return {
      id,
      g,
      t17: false,
      affixZh: "",
      zh: [labelBase(l.label.zh)],
      en: [labelBase(l.label.en)],
      hiddenZh: [],
      hiddenEn: [],
      input: {
        kind: "rarity",
        options: l.rarity,
        corruption: [
          // 「未汙染」是介面字(遊戲只有「已汙染」行):去掉「已」加「未」
          { id: "uncorrupted", zh: `未${corruptedZh.replace(/^已/, "")}`, en: `Not ${corruptedEn}` },
          { id: "corrupted", zh: corruptedZh, en: corruptedEn }
        ],
        def: { choice: def }
      },
      terms: (v, lang) => conditionTerms(l, v, lang),
      condTerms: (c, lang, g2) => conditionTermsFor(l, c, lang, g2),
      fragment: (v, lang) => conditionTerms(l, v, lang)?.join(" ") ?? null,
      // 汙染 term 整行比對「已汙染」:語料裡這一行本身(ambient / 隱藏行)就是要比對的對象
      ownLine: (line) => line === l.corrupted.zh || line === l.corrupted.en || line === l.twice?.zh || line === l.twice?.en
    };
  }
  var CONDITION_SECTIONS = {
    poe1: ["vendor_bases_cond", "item_mod_values_cond"],
    poe2: ["vendor_bases_cond", "tablet_mods_cond", "item_mod_values_poe2_cond"]
  };
  function isConditionSectionId(id) {
    return CONDITION_SECTIONS.poe1.includes(id) || CONDITION_SECTIONS.poe2.includes(id);
  }
  var TABLET_TYPE_ENTRY = {
    id: "tablet_type",
    g: 0,
    t17: false,
    affixZh: "",
    zh: ["碑牌種類"],
    en: ["Tablet type"],
    hiddenZh: [],
    hiddenEn: [],
    input: { kind: "select", options: [...TABLET_TYPES], def: { choice: TABLET_TYPES[0].id } },
    fragment: (v, lang) => TABLET_TYPES.find((x) => x.id === v.choice)?.[lang] ?? null,
    // 碑牌名稱行(「挑戰之輻照碑牌」)就是要比對的對象
    ownLine: (line) => TABLET_TYPES.some((x) => line.includes(x.zh) || line.includes(x.en))
  };
  function conditionSections(game, labels) {
    const e = rarityConditionEntry(labels, "item_rarity_class", "r");
    if (!e) return [];
    return CONDITION_SECTIONS[game].map((id) => ({
      game,
      id,
      kind: "numeric",
      sectionOf: SECTION_HOSTS[id],
      title: "稀有度 / 汙染",
      titleEn: "Rarity / corruption",
      note: "物品稀有度(可多選)與是否汙染,各自一個 term(同時成立);與這一頁的勾選合成同一條字串。",
      limit: 250,
      groups: ["條件"],
      groupsEn: ["Conditions"],
      entries: id === "tablet_mods_cond" ? [e, TABLET_TYPE_ENTRY] : [e],
      ambientZh: [],
      ambientEn: [],
      namePrefixZh: [],
      nameSuffixZh: [],
      namePrefixEn: [],
      nameSuffixEn: []
    }));
  }
  function rarityConditionText(e, v, lang) {
    if (e.input.kind !== "rarity") return null;
    const c = parseRarityChoice(v.choice);
    const name = (o) => lang === "en" ? o.en : o.zh;
    const parts = [];
    const r = e.input.options.filter((o) => c.rarity.includes(o.id));
    if (r.length) parts.push(r.map(name).join(lang === "en" ? ", " : "、"));
    const corr = e.input.corruption.find((o) => o.id === c.corruption);
    if (corr) parts.push(name(corr));
    return parts.length ? parts.join(" · ") : null;
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/view.ts
  function enLine(d) {
    return d.en.length ? d.en.join(" / ") : zhLine(d);
  }
  function lineIn(d, lang) {
    return lang === "zh" ? zhLine(d) : enLine(d);
  }
  function otherLine(d, lang) {
    if (lang === "zh") return d.en.length ? d.en.join(" / ") : "";
    return d.zh[0] ?? "";
  }
  function extraLines(d, lang) {
    const n = (lang === "zh" ? d.zh : d.en).length;
    return n > 1 ? n - 1 : 0;
  }
  function lowerAscii(s) {
    return s.replace(/[A-Z]/g, (c) => c.toLowerCase());
  }
  function entryMatches(d, needle) {
    if (d.zh.some((l) => l.includes(needle))) return true;
    if (d.en.some((l) => lowerAscii(l).includes(needle))) return true;
    if (d.affixZh && d.affixZh.includes(needle)) return true;
    return lowerAscii(d.id).includes(needle);
  }
  function pageHasT17(page) {
    return page.entries.some((e) => e.t17);
  }
  function visibleRows(page, picked, f) {
    const needle = lowerAscii(f.search.trim());
    const out = [];
    for (let pass = 0; pass < 2; pass++) {
      const wantPicked = pass === 0;
      page.entries.forEach((e, i) => {
        if (picked.has(i) !== wantPicked) return;
        if (f.group >= 0 && e.g !== f.group) return;
        if (f.t17 === "only" && !e.t17) return;
        if (f.t17 === "hide" && e.t17) return;
        if (needle && !entryMatches(e, needle)) return;
        out.push(i);
      });
    }
    return out;
  }
  function lengthLevel(len, limit) {
    if (len > limit) return "bad";
    if (len > Math.trunc(limit * 4 / 5)) return "warn";
    return "ok";
  }
  function hiddenPreview(d, lang, max = 4) {
    const h = lang === "zh" ? d.hiddenZh : d.hiddenEn;
    return { lines: h.slice(0, max), more: Math.max(0, h.length - max) };
  }
  function condText(e, v, lang) {
    if (e.fragment(v, lang) === null) return null;
    if (e.input.kind === "rarity") return rarityConditionText(e, v, lang);
    if (e.input.kind === "select") {
      const o = e.input.options.find((x) => x.id === v.choice);
      if (o) return lang === "en" ? o.en : o.zh;
    }
    if (e.input.kind !== "range") return v.choice ?? (typeof v.min === "number" ? `≥${v.min}` : null);
    const pct = e.input.percent ? "%" : "";
    const op = rangeOp(v);
    if (op === "ge") return `≥${v.min}${pct}`;
    if (op === "le") return `≤${v.max}${pct}`;
    if (op === "range") return `${v.min}–${v.max}${pct}`;
    return null;
  }
  function sectionSummary(page, picked, valueOf, labelLang) {
    const set = new Set(picked);
    const out = [];
    page.entries.forEach((e, i) => {
      if (!set.has(i)) return;
      out.push({ id: e.id, label: (labelLang === "en" ? e.en[0] : e.zh[0]) ?? e.id, cond: condText(e, valueOf(e), labelLang) });
    });
    return out;
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/pages/numeric-pages.ts
  var ALL_OPS = ["ge", "le", "range"];
  var POE1_MAP = [
    { id: "tier", key: "ItemDisplayMapTier", digits: 2, percent: false, def: { min: 16 }, lo: 1, hi: 17 },
    { id: "atlas_drops", key: "ItemDisplayMapDropScalingBonus", short: { zh: "落物", en: "Drops" }, digits: 3, percent: true, def: { min: 80 } },
    { id: "rarity", key: "ItemDisplayMapRarityIncrease", short: { zh: "稀有度", en: "Rarity" }, digits: 3, percent: true, def: { min: 80 } },
    { id: "pack", key: "ItemDisplayMapPackSizeIncrease", short: { zh: "大小", en: "Size" }, digits: 3, percent: true, def: { min: 30 } },
    { id: "currency", key: "ItemDisplayMapCurrencyDropBonus", short: { zh: "通貨", en: "Currency" }, digits: 3, percent: true, def: { min: 50 } },
    { id: "maps", key: "ItemDisplayMapMapDropBonus", short: { zh: "地圖", en: "Maps" }, digits: 3, percent: true, def: { min: 50 } },
    { id: "divination", key: "ItemDisplayMapDivinationCardDropBonus", short: { zh: "運卡", en: "Cards" }, digits: 3, percent: true, def: { min: 50 } }
  ];
  var POE2_WAYSTONE = [
    { id: "tier", key: "ItemDisplayMapTier", digits: 2, percent: false, def: { min: 15 }, lo: 1, hi: 16 },
    { id: "rarity", key: "ItemDisplayMapItemRarity", short: { zh: "品稀有度", en: "m Rarity" }, digits: 3, percent: true, def: { min: 50 } },
    { id: "pack", key: "ItemDisplayMapPack", short: { zh: "大小", en: "Size" }, digits: 3, percent: true, def: { min: 30 } },
    { id: "monster_rarity", key: "ItemDisplayMapMonsterRarity", short: { zh: "物稀有度", en: "r Rarity" }, digits: 3, percent: true, def: { min: 30 } },
    { id: "waystone_drop", key: "ItemDisplayMapWaystoneDropChance", short: { zh: "落機率", en: "Chance" }, digits: 3, percent: true, def: { min: 100 } },
    { id: "magic_monsters", key: "ItemDisplayMapMagicMonsterQuantityBonus", short: { zh: "法怪物", en: "c Monsters" }, digits: 3, percent: true, def: { min: 30 } },
    { id: "rare_monsters", key: "ItemDisplayMapRareMonsterQuantityBonus", short: { zh: "有怪物", en: "e Monsters" }, digits: 3, percent: true, def: { min: 30 } },
    { id: "experience", key: "ItemDisplayMapExperienceGained", short: { zh: "經驗值", en: "Gained" }, digits: 3, percent: true, def: { min: 20 } },
    { id: "effectiveness", key: "ItemDisplayMapMonsterEffectiveness", short: { zh: "效能", en: "ness" }, digits: 3, percent: true, def: { min: 20 } }
  ];
  var RARITY_ENTRY_ID = "item_rarity_class";
  var REVIVES_KEY = "NumberOfPortalsPerWaystone";
  var MAX_REVIVES = 6;
  function affixCountEntry(labels) {
    const zh = labels.zh[REVIVES_KEY];
    const en = labels.en[REVIVES_KEY];
    if (!zh || !en) return null;
    const name = { zh: labelBase(zh).replace(/^可用的/, ""), en: labelBase(en).replace(/^Revives /, "") };
    return {
      id: "affix_count",
      g: 0,
      t17: false,
      affixZh: "",
      zh: ["詞綴數量(6 = 6 條以上)"],
      en: ["Modifiers (6 = 6 or more)"],
      hiddenZh: [],
      hiddenEn: [],
      input: { kind: "range", digits: 1, percent: false, ops: ALL_OPS, lo: 0, hi: MAX_REVIVES, def: { min: MAX_REVIVES } },
      fragment: (v, lang) => {
        if (!rangeOp(v)) return null;
        const revives = (n) => Math.max(0, MAX_REVIVES - n);
        const re = rangeRegex({ min: revives(v.max ?? MAX_REVIVES), max: revives(v.min ?? 0) }, { digits: 1 });
        return re ? `${name[lang]}: ${re}` : null;
      }
      // 沒有 followMode:篩哪一種換界石,跟勾選的詞綴同時成立(同階級)
    };
  }
  var NUMERIC_LABEL_KEYS = {
    poe1: [...POE1_MAP.map((s) => s.key), ...RARITY_LABEL_KEYS],
    poe2: [...POE2_WAYSTONE.map((s) => s.key), REVIVES_KEY, ...RARITY_LABEL_KEYS]
  };
  function numEntry(s, labels) {
    const zh = labels.zh[s.key];
    const en = labels.en[s.key];
    if (!zh || !en) return null;
    return {
      id: s.id,
      g: 0,
      t17: false,
      affixZh: "",
      zh: [labelBase(zh)],
      en: [labelBase(en)],
      hiddenZh: [],
      hiddenEn: [],
      input: {
        kind: "range",
        digits: s.digits,
        percent: s.percent,
        ops: s.ops ?? ALL_OPS,
        lo: s.lo ?? 0,
        hi: s.hi ?? (s.digits === 3 ? 999 : 99),
        def: s.def
      },
      // 階級在物品名稱「（階級 N）」,不在屬性行(見 frag.ts mapTierFragment);其餘是「標籤: +N%」屬性行
      fragment: s.id === "tier" ? (v, lang) => mapTierFragment(v, s.digits, lang, s.hi ?? 0) : (v, lang) => shortPropertyFragment(lang === "zh" ? zh : en, s.short?.[lang], v, s.digits),
      // 階級 = 篩哪一種地圖,不跟模式(否則「含任一個」只要階級符合就亮)
      ...s.id === "tier" ? { ownLine: isTierNameLine } : { followMode: true }
    };
  }
  function numericPages(game, labels) {
    if (!labels) return [];
    const specs = game === "poe1" ? POE1_MAP : POE2_WAYSTONE;
    const entries = [...specs.map((s) => numEntry(s, labels)), game === "poe2" ? affixCountEntry(labels) : null, rarityConditionEntry(labels, RARITY_ENTRY_ID, "rare")].filter((e) => e !== null);
    if (!entries.length) return [];
    const poe1 = game === "poe1";
    return [{
      game,
      id: poe1 ? "map_numeric" : "waystone_numeric",
      kind: "numeric",
      // 第 32 步起嵌在詞綴頁頂端(不是獨立頁);id 只在內部使用(合併的 perPage、golden 雜湊)
      sectionOf: poe1 ? "map_mods" : "waystone_mods",
      title: poe1 ? "地圖數值條件" : "換界石數值條件",
      titleEn: poe1 ? "Map values" : "Waystone values",
      note: poe1 ? "地圖屬性行(階級、輿圖掉落物、稀有度…)的數值條件,跟著上方模式:含任一個 = 與詞綴一起算,任一成立;其他模式每條都要成立。階級、稀有度、汙染一律要成立。標籤取自 GGPK clientstrings;只取標籤結尾幾個字,比對「標籤: +N%」,階級比對名稱「（階級 N）」。" : "換界石屬性行(階級、稀有度、怪群大小…)的數值條件,跟著上方模式:含任一個 = 與詞綴一起算,任一成立;其他模式每條都要成立。階級、詞綴數量、稀有度、汙染一律要成立。遊戲搜尋不能直接數詞綴,詞綴數量是換算成「可用的復活數」(6 減詞綴數)去比對,所以 6 條與更多條分不出來。標籤取自 GGPK clientstrings;只取標籤結尾幾個字,比對「標籤: +N%」,階級比對名稱「（階級 N）」。",
      limit: 250,
      groups: ["數值"],
      groupsEn: ["Values"],
      entries,
      ambientZh: [],
      ambientEn: [],
      namePrefixZh: [],
      nameSuffixZh: [],
      namePrefixEn: [],
      nameSuffixEn: []
    }];
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/pages/vendor-pages.ts
  var INFLUENCES = [
    { id: "shaper", key: "ItemPopupShaperItem" },
    { id: "elder", key: "ItemPopupElderItem" },
    { id: "crusader", key: "ItemPopupCrusaderItem" },
    { id: "redeemer", key: "ItemPopupRedeemerItem" },
    { id: "hunter", key: "ItemPopupHunterItem" },
    { id: "warlord", key: "ItemPopupWarlordItem" },
    { id: "exarch", key: "ItemPopupSearingExarchItem" },
    { id: "eater", key: "ItemPopupEaterofWorldsItem" }
  ];
  var VENDOR_LABEL_KEYS = {
    poe1: ["ItemLevelPopup", "Quality", "ItemDisplayStringSockets", "Level", ...RARITY_LABEL_KEYS, ...INFLUENCES.map((i) => i.key)],
    poe2: ["ItemLevelPopup", "Quality", "Level", ...RARITY_LABEL_KEYS]
  };
  var COLOR_OPTIONS = [
    { id: "r", zh: "紅 R", en: "Red R" },
    { id: "g", zh: "綠 G", en: "Green G" },
    { id: "b", zh: "藍 B", en: "Blue B" },
    { id: "w", zh: "白 W", en: "White W" }
  ];
  function base(id, g, zh, en) {
    return { id, g, t17: false, affixZh: "", zh: [zh], en: [en], hiddenZh: [], hiddenEn: [] };
  }
  function vendorPages(game, labels) {
    if (!labels) return [];
    const L = (key) => {
      const zh = labels.zh[key];
      const en = labels.en[key];
      return zh && en ? { zh, en } : null;
    };
    const entries = [];
    const poe1 = game === "poe1";
    const sockets = L("ItemDisplayStringSockets");
    if (poe1) {
      const LINK_OPTIONS = ["6", "5", "4", "3", "2"].map((n) => ({ id: n, zh: `${n}L`, en: `${n}L` }));
      entries.push({
        ...base("links", 0, "連結數(≥)", "Linked sockets (≥)"),
        untested: true,
        anyGroup: "sockets",
        input: { kind: "select", options: LINK_OPTIONS, def: { choice: "6" } },
        fragment: (v) => linkedSockets(Number(v.choice))
      });
      entries.push({
        ...base("colored_links", 0, "全彩連結數(≥,不含白)", "Coloured links (≥, no white)"),
        untested: true,
        anyGroup: "sockets",
        input: { kind: "select", options: LINK_OPTIONS, def: { choice: "3" } },
        fragment: (v) => coloredLinks(Number(v.choice))
      });
      entries.push({
        ...base("link_colors", 0, "鏈接顏色(任意順序、相鄰)", "Linked colours (any order, adjacent)"),
        untested: true,
        anyGroup: "sockets",
        input: { kind: "colors", maxTotal: 6, def: { choice: "rgb" } },
        fragment: (v) => linkColors(v.choice ?? "")
      });
      if (sockets) {
        entries.push({
          ...base("rgb_group", 0, "紅綠藍同組(彩色石配方,不必相鄰)", "R, G and B in one linked group (chromatic recipe)"),
          untested: true,
          anyGroup: "sockets",
          input: { kind: "select", options: [{ id: "rgb", zh: "紅綠藍", en: "R G B" }], def: { choice: "rgb" } },
          fragment: (_v, lang) => rgbGroup(lang === "zh" ? sockets.zh : sockets.en)
        });
        entries.push({
          ...base("socket_colors", 0, "插槽顏色數(≥)", "Socket colour count (≥)"),
          untested: true,
          anyGroup: "sockets",
          input: { kind: "count", options: COLOR_OPTIONS, lo: 1, hi: 6, def: { choice: "b", min: 3 } },
          fragment: (v, lang) => socketColorCount(lang === "zh" ? sockets.zh : sockets.en, v.choice ?? "", v.min ?? 0)
        });
      }
    }
    const ilvl = L("ItemLevelPopup");
    if (ilvl) {
      entries.push({
        ...base("ilvl", 1, labelBase(ilvl.zh), labelBase(ilvl.en)),
        input: { kind: "range", digits: 3, percent: false, ops: ["ge", "le", "range"], lo: 1, hi: 100, def: { min: 86 } },
        fragment: (v, lang) => propertyFragment(lang === "zh" ? ilvl.zh : ilvl.en, v, 3, false)
      });
    }
    const quality = L("Quality");
    if (quality) {
      entries.push({
        ...base("quality", 1, labelBase(quality.zh), labelBase(quality.en)),
        input: { kind: "range", digits: 2, percent: true, ops: ["ge", "le", "range"], lo: 0, hi: 30, def: { min: 20 } },
        fragment: (v, lang) => propertyFragment(lang === "zh" ? quality.zh : quality.en, v, 2, true)
      });
    }
    const gemLevel = L("Level");
    if (gemLevel) {
      entries.push({
        ...base("gem_level", 1, `寶石${labelBase(gemLevel.zh)}(≥)`, `Gem ${labelBase(gemLevel.en)} (≥)`),
        input: { kind: "range", digits: 2, percent: false, ops: ["ge"], lo: 1, hi: 21, def: { min: 20 } },
        // 行首錨定:「等級」也出現在「物品等級」「怪物等級」「需求等級」裡
        fragment: (v, lang) => propertyFragment(lang === "zh" ? gemLevel.zh : gemLevel.en, { min: v.min }, 2, false, true)
      });
    }
    const cond = rarityConditionEntry(labels, "corrupted", "|c", 1);
    if (cond) entries.push(cond);
    if (poe1) {
      const infl = INFLUENCES.map((i) => ({ id: i.id, t: L(i.key) })).filter((x) => x.t !== null);
      if (infl.length) {
        entries.push({
          ...base("influence", 2, "勢力基底", "Influenced base"),
          input: {
            kind: "select",
            options: [{ id: "any", zh: "任一勢力", en: "Any influence" }, ...infl.map((x) => ({ id: x.id, zh: labelBase(x.t.zh), en: labelBase(x.t.en) }))],
            def: { choice: "any" }
          },
          fragment: (v, lang) => {
            const pick = v.choice === "any" || !v.choice ? infl : infl.filter((x) => x.id === v.choice);
            return pick.length ? wholeLine(pick.map((x) => lang === "zh" ? x.t.zh : x.t.en)) : null;
          }
        });
      }
    }
    if (!entries.length) return [];
    return [{
      game,
      id: poe1 ? "vendor_items" : "vendor_items_poe2",
      kind: "sockets",
      title: "商店 / 物品條件",
      titleEn: "Vendor & item conditions",
      note: poe1 ? "連結 / 插槽顏色:勾的項目任一成立就亮(併成一個 term);物品等級、品質、已汙染、勢力:每條各自一個 term(同時成立)。插槽相關假設繁中客戶端顯示 R-G-B 不翻譯;「紅綠藍同組」用前瞻寫法,待實測。" : "物品等級、品質、已汙染、寶石等級。每條各自一個 term(同時成立)。",
      limit: 250,
      groups: poe1 ? ["插槽與連結", "物品屬性", "勢力"] : ["插槽與連結", "物品屬性"],
      groupsEn: poe1 ? ["Sockets & links", "Item properties", "Influence"] : ["Sockets & links", "Item properties"],
      entries,
      ambientZh: [],
      ambientEn: [],
      namePrefixZh: [],
      nameSuffixZh: [],
      namePrefixEn: [],
      nameSuffixEn: []
    }];
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/pages/renamed-entry-ids.ts
  var RENAMED_ENTRY_IDS = {
    stat_285773939: "indexable_support_154",
    // Flamewood
    stat_3227145554: "indexable_support_133",
    // Impending Doom
    stat_4096329121: "indexable_support_168",
    // Living Lightning
    stat_254728692: "indexable_support_33",
    // Pierce
    stat_2910545715: "indexable_support_148",
    // Prismatic Burst
    stat_1169502663: "effect_2455845502"
    // Grants Level # Frostbite Skill
  };

  // ../../../tmp/ref/exile-appraiser/regex/src/pages/item-mods.ts
  var ITEM_MOD_PAGE_IDS = {
    poe1: "item_mod_values",
    poe2: "item_mod_values_poe2"
  };
  function isItemModPageId(id) {
    return id === ITEM_MOD_PAGE_IDS.poe1 || id === ITEM_MOD_PAGE_IDS.poe2;
  }
  var ITEM_MOD_TRADE_CATS = ["explicit", "implicit", "crafted", "fractured"];
  var MAX_ANCHOR_TEXT = { zh: 40, en: 60 };
  var ITEM_MOD_CATEGORIES = [
    { id: "life", zh: "生命", en: "Life" },
    { id: "mana", zh: "魔力", en: "Mana" },
    { id: "es", zh: "能量護盾", en: "Energy Shield" },
    { id: "resist", zh: "抗性", en: "Resistances" },
    { id: "attr", zh: "屬性", en: "Attributes" },
    { id: "speed", zh: "攻速 / 施速", en: "Attack / Cast Speed" },
    { id: "damage", zh: "傷害", en: "Damage" },
    { id: "move", zh: "移動速度", en: "Movement Speed" },
    { id: "other", zh: "其他", en: "Other" }
  ];
  function itemModCategory(ref) {
    const r = ref.toLowerCase();
    if (/\bmovement speed\b/.test(r)) return "move";
    if (/\bresistances?\b/.test(r)) return "resist";
    if (/\b(strength|dexterity|intelligence|attributes)\b/.test(r)) return "attr";
    if (/\benergy shield\b/.test(r)) return "es";
    if (/\blife\b/.test(r)) return "life";
    if (/\bmana\b/.test(r)) return "mana";
    if (/\b(attack|cast) speed\b/.test(r)) return "speed";
    if (/\bdamage\b/.test(r)) return "damage";
    return "other";
  }
  var isObj3 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
  function liteOf(s) {
    const ref = typeof s.ref === "string" ? s.ref : "";
    if (!ref || !Array.isArray(s.matchers)) return null;
    const strings = [];
    const plain = [];
    const same = [];
    for (const m of s.matchers) {
      if (!isObj3(m) || typeof m.string !== "string") continue;
      strings.push(m.string);
      if (m.negate !== true) same.push(m.string);
      if (m.negate !== true && m.value === void 0 && m.superseded !== true) plain.push(m.string);
    }
    let statId = null;
    const ids = isObj3(s.trade) && isObj3(s.trade.ids) ? s.trade.ids : {};
    for (const c of ITEM_MOD_TRADE_CATS) {
      const v = ids[c];
      if (Array.isArray(v) && typeof v[0] === "string") {
        const dot = v[0].indexOf(".");
        statId = dot >= 0 ? v[0].slice(dot + 1) : v[0];
        break;
      }
    }
    return { ref, statId, dp: s.dp === true, strings, plain, same };
  }
  function parseStatsNdjson(text) {
    const out = [];
    let start = 0;
    while (start < text.length) {
      let end = text.indexOf("\n", start);
      if (end < 0) end = text.length;
      const line = text.slice(start, end).trim();
      start = end + 1;
      if (!line) continue;
      let j;
      try {
        j = JSON.parse(line);
      } catch {
        continue;
      }
      if (!isObj3(j)) continue;
      const list = Array.isArray(j.stats) ? j.stats : [j];
      for (const s of list) {
        if (!isObj3(s)) continue;
        const l = liteOf(s);
        if (l) out.push(l);
      }
    }
    return out;
  }
  var SLOT = "\0";
  var isDigit = (c) => c >= "0" && c <= "9";
  function stripPlus(s) {
    return s.replace(/\+(?=#)/g, "");
  }
  function normLine(s, fold2) {
    const t = stripPlus(s).trim().replace(/#/g, SLOT);
    return fold2 ? t.toLowerCase() : t;
  }
  function runsOf(line, idx) {
    const out = [];
    let i = 0;
    while (i < line.length) {
      const c = line[i];
      if (c === SLOT) {
        const before = line.slice(0, i);
        out.push({ line: idx, before, after: line.slice(i + 1) });
        i++;
      } else if (isDigit(c)) {
        let j = i;
        while (j < line.length && isDigit(line[j])) j++;
        const before = line.slice(0, line[i - 1] === "+" ? i - 1 : i);
        out.push({ line: idx, before, after: line.slice(j) });
        i = j;
      } else i++;
    }
    return out;
  }
  var cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;
  function buildModIndex(stats, lang) {
    const fold2 = lang === "en";
    const lineNo = /* @__PURE__ */ new Map();
    const lines = [];
    for (const s of stats) {
      for (const str2 of s.strings) {
        for (const part of str2.split("\n")) {
          const n = normLine(part, fold2);
          if (!n || lineNo.has(n)) continue;
          lineNo.set(n, lines.length);
          lines.push(n);
        }
      }
    }
    const runs = [];
    lines.forEach((l, i) => {
      runs.push(...runsOf(l, i));
    });
    const byAfter = [...runs].sort((a, b) => cmp(a.after, b.after));
    return { lines, byAfter, lineNo, fold: fold2 };
  }
  function lowerBound(arr, key, get) {
    let lo = 0;
    let hi = arr.length;
    while (lo < hi) {
      const mid = lo + hi >> 1;
      if (get(arr[mid]) < key) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  function prefixRange(arr, prefix, get) {
    const a = lowerBound(arr, prefix, get);
    let lo = a;
    let hi = arr.length;
    while (lo < hi) {
      const mid = lo + hi >> 1;
      if (get(arr[mid]).startsWith(prefix)) lo = mid + 1;
      else hi = mid;
    }
    return [a, lo];
  }
  var META = ".^$*+?()[]{}|\\";
  function escapeFragText(s) {
    let out = "";
    for (const c of s) out += META.includes(c) ? "\\" + c : c;
    return out;
  }
  var MAX_SCAN = 1500;
  var LINE_END = "($| \\()";
  var MARKER_HEAD = " (";
  function afterMatches(other, s, exact) {
    let i = 0;
    let k = 0;
    while (k < s.length) {
      if (i >= other.length) return false;
      if (other[i] === SLOT) {
        if (s[k] === "+") {
          k++;
          if (k >= s.length) return true;
        }
        if (!isDigit(s[k])) return false;
        while (k < s.length && isDigit(s[k])) k++;
        i++;
        continue;
      }
      if (other[i] !== s[k]) return false;
      i++;
      k++;
    }
    return !exact || i === other.length || other.startsWith(MARKER_HEAD, i);
  }
  function suffixMatch(b, other) {
    let i = b.length - 1;
    let o = other.length - 1;
    while (i >= 0 && o >= 0) {
      if (other[o] === SLOT) {
        if (!isDigit(b[i])) break;
        while (i >= 0 && isDigit(b[i])) i--;
        if (i >= 0 && b[i] === "+") i--;
        o--;
        continue;
      }
      if (other[o] !== b[i]) break;
      i--;
      o--;
    }
    return { n: b.length - 1 - i, whole: i < 0 && o < 0 };
  }
  function plainHead(s) {
    for (let i = 0; i < s.length; i++) if (isDigit(s[i])) return s.slice(0, i);
    return s;
  }
  function chooseAnchor(idx, template, plusHint, limit = MAX_ANCHOR_TEXT[idx.fold ? "en" : "zh"], sameLines = []) {
    const shown = stripPlus(template).trim();
    const own = idx.fold ? shown.toLowerCase() : shown;
    const at = own.indexOf("#");
    if (at < 0 || own.indexOf("#", at + 1) >= 0 || own.length !== shown.length) return null;
    const ownNorm = own.replace(/#/g, SLOT);
    const same = /* @__PURE__ */ new Set();
    const ownLine = idx.lineNo.get(ownNorm);
    if (ownLine !== void 0) same.add(ownLine);
    for (const s of sameLines) {
      for (const part of s.split("\n")) {
        const n = idx.lineNo.get(normLine(part, idx.fold));
        if (n !== void 0) same.add(n);
      }
    }
    const B = ownNorm.slice(0, at);
    const A = ownNorm.slice(at + 1);
    const shownB = shown.slice(0, at);
    const shownA = shown.slice(at + 1);
    const pStarts = [0];
    for (let i = 1; i <= shownB.length; i++) {
      if (isWordBreak(shownB[i - 1]) && (i === shownB.length || !/\s/.test(shownB[i]))) pStarts.push(i);
    }
    if (!pStarts.includes(shownB.length)) pStarts.push(shownB.length);
    const sEnds = [];
    for (let k = 0; k < shownA.length; k++) if (isWordBreak(shownA[k]) && (k === 0 || !/\s/.test(shownA[k - 1]))) sEnds.push(k);
    sEnds.push(shownA.length);
    let best = null;
    const consider = (j, caret, k, dollar) => {
      const p = shownB.slice(shownB.length - j);
      const s = shownA.slice(0, k);
      if (!p && !s && !caret && !dollar) return;
      const plus = plusHint || p.length > 0 || caret;
      const cost = escapeFragText(p).length + escapeFragText(s).length + (caret ? 1 : 0) + (dollar ? 1 : 0);
      if (cost > limit) return;
      if (!best || cost > best.cost || cost === best.cost && s.length > best.s.length) {
        best = { p, s, caret, dollar, plus, cost };
      }
    };
    const needP = (conflicts) => {
      let j = 0;
      let caret = false;
      for (const c of conflicts) {
        if (same.has(c.line)) continue;
        const m = suffixMatch(B, c.before);
        if (m.n >= B.length) {
          if (m.whole) return null;
          caret = true;
        } else j = Math.max(j, m.n + 1);
      }
      if (caret) return { j: B.length, caret: true };
      return { j, caret: false };
    };
    const conflictsOf = (s, exact) => {
      const head = plainHead(s);
      let [a, b] = prefixRange(idx.byAfter, head, (r) => r.after);
      if (exact && head === s) {
        let e = a;
        while (e < b && idx.byAfter[e].after === s) e++;
        const [ma, mb] = prefixRange(idx.byAfter, s + MARKER_HEAD, (r) => r.after);
        return [...idx.byAfter.slice(a, e), ...idx.byAfter.slice(ma, mb)];
      } else if (b - a > MAX_SCAN && !exact) return null;
      const out = [];
      for (let i = a; i < b; i++) {
        const r = idx.byAfter[i];
        if (head === s ? !exact || r.after === s : afterMatches(r.after, s, exact)) out.push(r);
      }
      return out;
    };
    const trySide = (k, dollar) => {
      const list = conflictsOf(A.slice(0, k), dollar);
      if (!list) return;
      const n = needP(list);
      if (!n) return;
      for (const start of pStarts) {
        const j = shownB.length - start;
        if (n.caret) {
          if (start === 0) consider(j, true, k, dollar);
          continue;
        }
        if (j >= n.j) consider(j, false, k, dollar);
        if (start === 0) consider(j, true, k, dollar);
      }
    };
    trySide(A.length, true);
    for (const k of sEnds) trySide(k, false);
    return best;
  }
  function isWordBreak(c) {
    return /[\s,，、:：;；。.!！?？()（）「」『』[\]/·]/.test(c);
  }
  var ITEM_MOD_MAX = 999;
  function itemModFragment(a, v) {
    const op = rangeOp(v);
    if (!op) return null;
    if (op !== "ge" && (v.max > ITEM_MOD_MAX || v.max < 0)) return null;
    const num = readableRangeRegex(
      { min: op === "le" ? void 0 : v.min, max: op === "ge" ? void 0 : v.max },
      { digits: 3, open: op === "ge" }
    );
    if (!num) return null;
    const bounded = op !== "ge";
    const left = bounded && !a.p && !a.caret ? "(^|[^0-9])" : "";
    const right = bounded && !a.s && !a.dollar ? "([^0-9]|$)" : "";
    let p = sideText(a, "p");
    if (!a.caret && p.startsWith("!")) p = "\\" + p;
    if (a.or) {
      const lines = [`${p}\\+?${num}${sideText(a, "s")}`, ...a.or.map((o) => `${escapeFragText(o.p)}\\+?${num}${escapeFragText(o.s)}`)];
      return `^(${lines.join("|")})${LINE_END}`;
    }
    return `${a.caret ? "^" : ""}${p}${left}${a.plus ? "\\+?" : ""}${num}${sideText(a, "s")}${right}${a.dollar ? LINE_END : ""}`;
  }
  function altGroup(opts) {
    const nonEmpty = [...new Set(opts.filter((o) => o))];
    if (nonEmpty.length && nonEmpty.length < opts.length) return `(${nonEmpty.map(escapeFragText).join("|")})?`;
    return `(${opts.map(escapeFragText).join("|")})`;
  }
  function sideText(a, side) {
    const t = side === "p" ? a.p : a.s;
    const alt = a.alt;
    if (!alt || alt.side !== side) return escapeFragText(t);
    return escapeFragText(t.slice(0, alt.at)) + altGroup(alt.opts) + escapeFragText(t.slice(alt.at + alt.len));
  }
  function parseItemModForms(text, game) {
    let j;
    try {
      j = JSON.parse(text);
    } catch {
      return null;
    }
    if (!isObj3(j) || j.schema !== 1 || !isObj3(j[game])) return null;
    const g = j[game];
    const lang = (v) => {
      const out = {};
      if (!isObj3(v)) return out;
      for (const [k, xs] of Object.entries(v)) {
        if (Array.isArray(xs) && xs.length && xs.every((x) => typeof x === "string")) out[k] = xs;
      }
      return out;
    };
    return { zh: lang(g.zh), en: lang(g.en), printed: lang(g.printed) };
  }
  function splitForms(forms) {
    if (forms.some((f) => f.includes("\n"))) return null;
    const minLen = Math.min(...forms.map((f) => f.length));
    let cp = 0;
    while (cp < minLen && forms.every((f) => f[cp] === forms[0][cp])) cp++;
    let cs = 0;
    while (cs < minLen - cp && forms.every((f) => f[f.length - 1 - cs] === forms[0][forms[0].length - 1 - cs])) cs++;
    const opts = forms.map((f) => f.slice(cp, f.length - cs));
    if (opts.some((o) => o.includes("#"))) return null;
    return { cp, cs, opts };
  }
  function altAnchor(idx, forms, plusHint, limit, sameLines) {
    const shown = forms.map((f) => stripPlus(f).trim());
    const sp = splitForms(shown);
    if (!sp) return null;
    for (const f of shown) {
      const a2 = chooseAnchor(idx, f, plusHint, Number.MAX_SAFE_INTEGER, sameLines);
      const at = f.indexOf("#");
      if (!a2 || !a2.caret || !a2.dollar || a2.p !== f.slice(0, at) || a2.s !== f.slice(at + 1)) return null;
    }
    const f0 = shown[0];
    const hash = f0.indexOf("#");
    const p = f0.slice(0, hash);
    const s = f0.slice(hash + 1);
    const len = sp.opts[0].length;
    const alt = hash < sp.cp ? { side: "s", at: sp.cp - hash - 1, len, opts: sp.opts } : { side: "p", at: sp.cp, len, opts: sp.opts };
    const a = { p, s, caret: true, dollar: true, plus: true, cost: 0, alt };
    a.cost = sideText(a, "p").length + sideText(a, "s").length + 2;
    return a.cost > limit ? null : a;
  }
  function withPrinted(idx, base2, tpl, more, plusHint, limit, same) {
    if (!base2.caret || !base2.dollar) return base2;
    const alt = tpl.alts ? null : altAnchor(idx, [tpl.t, ...more], plusHint, limit, same);
    if (alt) return alt;
    const or = [];
    for (const f of more) {
      const a = chooseAnchor(idx, f, plusHint, limit, same);
      if (!a || !a.caret || !a.dollar) return base2;
      or.push({ p: a.p, s: a.s });
    }
    return { ...base2, plus: true, or };
  }
  function keyOfStat(s) {
    return s.statId ? `${s.statId}|${s.ref}` : null;
  }
  function coreForm(forms) {
    return forms.find((f) => forms.every((o) => o.includes(f)));
  }
  function templateOf(s, arb) {
    if (s.dp) return { reason: "decimal" };
    const single = s.plain.filter((m) => (m.match(/#/g) ?? []).length === 1);
    if (!single.length) return { reason: "multi_value" };
    let t = single[0].trim();
    let alts;
    let viaArb = false;
    if (single.length > 1) {
      const forms = single.map((m) => m.trim());
      const core = coreForm(forms);
      const picked = (arb ?? []).filter((f) => (f.match(/#/g) ?? []).length === 1).map((f) => f.trim());
      if (core && !picked.length) t = core;
      else {
        if (!picked.length) return { reason: "multi_form" };
        viaArb = true;
        if (picked.length === 1) t = picked[0];
        else {
          if (!splitForms(picked.map((f) => stripPlus(f).trim()))) return { reason: "multi_form" };
          t = picked[0];
          alts = picked;
        }
      }
    }
    if (t.includes("\n")) return { reason: "multiline" };
    return { t, ...alts ? { alts } : {}, ...viaArb ? { arb: true } : {} };
  }
  function withPrintedForms(tpl, printed = [], arb = []) {
    const same = (a, b) => stripPlus(a).trim() === stripPlus(b).trim();
    const usable = (list) => list.filter((f) => (f.match(/#/g) ?? []).length === 1 && !f.includes("\n"));
    const forms = usable(printed);
    if (!forms.length) return tpl;
    if ("reason" in tpl) {
      if (tpl.reason !== "multi_form") return tpl;
      const more2 = [...forms.slice(1), ...usable(arb).filter((f) => !forms.some((x) => same(x, f)))];
      return { t: forms[0], ...more2.length ? { more: more2 } : {}, arb: true };
    }
    const more = forms.filter((f) => ![tpl.t, ...tpl.alts ?? []].some((x) => same(x, f)));
    return more.length ? { ...tpl, more } : tpl;
  }
  function anchorOf(idx, tpl, plusHint, limit, same) {
    const base2 = tpl.alts ? altAnchor(idx, tpl.alts, plusHint || tpl.alts.some((f) => /\+#/.test(f)), limit, same) : chooseAnchor(idx, tpl.t, plusHint || /\+#/.test(tpl.t), limit, same);
    return base2 && tpl.more ? withPrinted(idx, base2, tpl, tpl.more, plusHint, limit, same) : base2;
  }
  var EMPTY_COUNTS = () => ({
    decimal: 0,
    multi_value: 0,
    multi_form: 0,
    multiline: 0,
    missing_lang: 0,
    no_unique: 0,
    too_long: 0
  });
  function buildItemModData(game, zhStats, enStats, forms = null) {
    const zhIdx = buildModIndex(zhStats, "zh");
    const enIdx = buildModIndex(enStats, "en");
    const enByKey = /* @__PURE__ */ new Map();
    for (const s of enStats) {
      const k = keyOfStat(s);
      if (k && !enByKey.has(k)) enByKey.set(k, s);
    }
    const excluded = EMPTY_COUNTS();
    const samples = {
      decimal: [],
      multi_value: [],
      multi_form: [],
      multiline: [],
      missing_lang: [],
      no_unique: [],
      too_long: []
    };
    const exclude = (r, ref) => {
      excluded[r]++;
      if (samples[r].length < 8) samples[r].push(ref);
    };
    const seenKey = /* @__PURE__ */ new Set();
    const seenText = /* @__PURE__ */ new Set();
    const pending = [];
    let itemStats = 0;
    let merged = 0;
    for (const zs of zhStats) {
      const key = keyOfStat(zs);
      if (!key || seenKey.has(key)) continue;
      seenKey.add(key);
      itemStats++;
      const es = enByKey.get(key);
      if (!es) {
        exclude("missing_lang", zs.ref);
        continue;
      }
      const zt = withPrintedForms(templateOf(zs, forms?.zh[key]), forms?.printed?.[key], forms?.zh[key]);
      if ("reason" in zt) {
        exclude(zt.reason, zs.ref);
        continue;
      }
      const et = templateOf(es, forms?.en[key]);
      if ("reason" in et) {
        exclude(et.reason, zs.ref);
        continue;
      }
      const textKey = `${stripPlus(zt.t)}${stripPlus(et.t).toLowerCase()}`;
      if (seenText.has(textKey)) {
        merged++;
        continue;
      }
      const plusHint = /\+#/.test(zs.ref);
      const za = anchorOf(zhIdx, zt, plusHint, MAX_ANCHOR_TEXT.zh, zs.same);
      const ea = anchorOf(enIdx, et, plusHint, MAX_ANCHOR_TEXT.en, es.same);
      if (!za || !ea) {
        exclude(longOnly(zhIdx, zt, za, plusHint, zs.same) || longOnly(enIdx, et, ea, plusHint, es.same) ? "too_long" : "no_unique", zs.ref);
        continue;
      }
      seenText.add(textKey);
      pending.push({
        statId: zs.statId,
        key,
        arb: zt.arb === true || et.arb === true,
        e: {
          ref: zs.ref,
          zh: zt.t,
          zhMore: zt.more ?? [],
          en: et.t,
          cat: itemModCategory(zs.ref),
          percent: zt.t.includes("#%") || et.t.includes("#%"),
          anchors: { zh: za, en: ea }
        }
      });
    }
    const ids = new Array(pending.length);
    const usedId = /* @__PURE__ */ new Set();
    for (const round of [false, true]) {
      pending.forEach((x, i) => {
        if (x.arb !== round) return;
        const id = usedId.has(x.statId) ? x.key : x.statId;
        usedId.add(id);
        ids[i] = id;
      });
    }
    const entries = pending.map((x, i) => ({ id: ids[i], ...x.e }));
    return { game, entries, itemStats, merged, excluded, samples };
  }
  function longOnly(idx, tpl, found, plusHint, same) {
    if (found) return false;
    if (tpl.alts) return anchorOf(idx, tpl, plusHint, 400, same) !== null;
    return chooseAnchor(idx, tpl.t, false, 400, same) !== null;
  }
  var ALL_OPS2 = ["ge", "le", "range"];
  function itemModPage(game, data) {
    const entries = (data?.entries ?? []).map((d) => ({
      id: d.id,
      g: ITEM_MOD_CATEGORIES.findIndex((c) => c.id === d.cat),
      t17: false,
      affixZh: "",
      zh: [d.zh],
      en: [d.ref],
      // 英文客戶端顯示的模板、繁中的其他寫法(搜尋也比對它)
      hiddenZh: d.zhMore,
      hiddenEn: [d.en],
      input: { kind: "range", digits: 3, percent: d.percent, ops: ALL_OPS2, lo: 0, hi: 999, def: { min: 1 } },
      fragment: (v, lang) => itemModFragment(d.anchors[lang], v),
      followMode: true
    }));
    const poe1 = game === "poe1";
    return {
      game,
      id: ITEM_MOD_PAGE_IDS[game],
      kind: "numeric",
      title: "物品詞綴數值",
      titleEn: "Item mod values",
      note: (poe1 ? "PoE1" : "PoE2") + " 物品詞綴(明確 / 固定 / 工藝 / 破裂)的數值條件,跟著上方模式:含任一個 = 任一成立;其他模式每條都要成立。模板取自 stats.ndjson,片段預設是整行模板文字(行首 / 行尾錨點),太長才以詞為單位往回縮,並保證在全部詞綴模板中唯一;只收恰好一個數值的詞綴(「附加 # 至 # 火焰傷害」這類不收),小數與負值不支援。",
      limit: 250,
      groups: ITEM_MOD_CATEGORIES.map((c) => c.zh),
      groupsEn: ITEM_MOD_CATEGORIES.map((c) => c.en),
      entries,
      ambientZh: [],
      ambientEn: [],
      namePrefixZh: [],
      nameSuffixZh: [],
      namePrefixEn: [],
      nameSuffixEn: []
    };
  }
  function filterItemMods(page, picked, f, cap = 200) {
    const words = f.search.toLowerCase().split(/\s+/).filter(Boolean);
    const pickedSet = new Set(picked);
    const match = (i) => {
      const e = page.entries[i];
      if (f.group >= 0 && e.g !== f.group) return false;
      if (!words.length) return true;
      const hay = [...e.zh, ...e.en, ...e.hiddenZh, ...e.hiddenEn].join("\n").toLowerCase();
      return words.every((w) => hay.includes(w));
    };
    const rows = [...pickedSet].filter((i) => i >= 0 && i < page.entries.length).sort((a, b) => a - b);
    let total = rows.length;
    if (f.pickedOnly) return { rows, total };
    for (let i = 0; i < page.entries.length; i++) {
      if (pickedSet.has(i) || !match(i)) continue;
      total++;
      if (rows.length < cap + pickedSet.size) rows.push(i);
    }
    return { rows, total };
  }
  function itemModGroupCounts(page) {
    const n = ITEM_MOD_CATEGORIES.map(() => 0);
    for (const e of page.entries) if (e.g >= 0 && e.g < n.length) n[e.g]++;
    return n;
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/pages/index.ts
  function algoPages(game, labels) {
    return [...numericPages(game, labels), ...vendorPages(game, labels), ...conditionSections(game, labels)];
  }
  function listedPages(pages) {
    return pages.filter((p) => !isSectionPage(p));
  }
  function isSectionPage(p) {
    return isAlgoPage(p) && !!p.sectionOf;
  }
  function sectionPageOf(pages, host) {
    const id = typeof host === "string" ? host : host.id;
    const game = typeof host === "string" ? void 0 : host.game;
    for (const p of pages) if (isSectionPage(p) && p.sectionOf === id && (!game || p.game === game)) return p;
    return null;
  }
  function hostIdOf(pages, id) {
    const p = pages.find((x) => x.id === id);
    return p && isSectionPage(p) ? p.sectionOf : id;
  }
  function combineOrder(pages, only) {
    const out = [];
    for (const p of listedPages(pages)) {
      if (only !== void 0 && p.id !== only) continue;
      out.push(p);
      const sec = sectionPageOf(pages, p);
      if (sec) out.push(sec);
    }
    return out;
  }
  function entryKey(page, i) {
    const d = page.entries[i];
    return isAlgoPage(page) ? d.id : keyOf(d);
  }
  function pageKeysOf(page, picked) {
    if (!isAlgoPage(page)) return collectKeys(page, picked);
    const set = new Set(picked);
    const keys = [];
    const alt = [];
    page.entries.forEach((d, i) => {
      if (!set.has(i)) return;
      keys.push(d.id);
      alt.push(zhLine(d));
    });
    return { keys, alt };
  }
  function algoEntryIndex(page, id) {
    const i = page.entries.findIndex((e) => e.id === id);
    if (i < 0 && Object.hasOwn(RENAMED_ENTRY_IDS, id)) return page.entries.findIndex((e) => e.id === RENAMED_ENTRY_IDS[id]);
    const cut = id.lastIndexOf("|");
    if (i >= 0 || cut < 0) return i;
    const ref = id.slice(cut + 1);
    return page.entries.findIndex((e) => e.id === id.slice(0, cut) && e.en[0] === ref);
  }
  function remapAlgoValues(page, values) {
    const out = {};
    for (const [id, v] of Object.entries(values)) {
      const i = algoEntryIndex(page, id);
      const key = i >= 0 ? page.entries[i].id : id;
      if (!(key in out) || key === id) out[key] = v;
    }
    return out;
  }
  function applyPageKeys(page, keys, alt = []) {
    if (!isAlgoPage(page)) return applyKeys(page, keys, alt);
    const picked = /* @__PURE__ */ new Set();
    let missed = 0;
    for (const k of keys) {
      const i = algoEntryIndex(page, k);
      if (i >= 0) picked.add(i);
      else missed++;
    }
    return { picked: [...picked].sort((a, b) => a - b), missed };
  }
  function defaultValue(e) {
    return { ...e.input.def };
  }
  function valueUsable(e, v, lang = "zh") {
    return e.fragment(v ?? e.input.def, lang) !== null;
  }
  function sanitizeValue(raw) {
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
    const r = raw;
    const v = {};
    if (typeof r.min === "number" && Number.isFinite(r.min)) v.min = Math.trunc(r.min);
    if (typeof r.max === "number" && Number.isFinite(r.max)) v.max = Math.trunc(r.max);
    if (typeof r.choice === "string") v.choice = r.choice.slice(0, 16);
    if (r.solo === true) v.solo = true;
    return v;
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/value-mods.ts
  var VALUE_PAGES = /* @__PURE__ */ new Set(["poe2/tablet_mods"]);
  var REORDERED = {
    // issue #225
    TowerRitualRerollCostIncrease: { zh: "地圖中的祭祀神壇重骰所需的貢禮數量減少#%" }
  };
  var ONE_WORD = {
    zh: { re: /[一首]/, frag: "[一首]" },
    en: { re: /\ban\b/i, frag: "an" }
  };
  var SAME_MEANING = ["TowerAdditionalAzmeriWisp1", "TowerMapBossAdditionalSpirit"];
  function withSame(page, i) {
    if (!SAME_MEANING.includes(page.entries[i].id)) return [i];
    return page.entries.flatMap((e, k) => SAME_MEANING.includes(e.id) ? [k] : []);
  }
  var RANGE_TEXT = "(\\([^)]*\\))?";
  var RANGE_TEXT_SHORT = "(\\(.*\\))?";
  var DIGITS = 3;
  var escapeText = (s) => s.replace(/[\\^$.|?*+()[\]{}]/g, (c) => "\\" + c);
  function isValuePage(page) {
    return VALUE_PAGES.has(`${page.game}/${page.id}`);
  }
  function entryHasValue(page, i, lang) {
    if (!isValuePage(page) || !page.entries[i]) return false;
    const l = entryLines(page.entries[i], lang);
    return [...l.texts, ...l.alts].some((t) => t.includes("#"));
  }
  function valueActive(page, i, v, lang) {
    const op = rangeOp(v);
    if (!op || !entryHasValue(page, i, lang)) return false;
    return !(op === "ge" && v.min <= 1);
  }
  function isSolo(page, i, values) {
    return isValuePage(page) && values?.[page.entries[i]?.id]?.solo === true;
  }
  function splitValued(page, picks, values, lang) {
    const plain = [];
    const valued = [];
    for (const i of picks) (valueActive(page, i, values?.[page.entries[i]?.id], lang) ? valued : plain).push(i);
    return { plain, valued };
  }
  var specCache = /* @__PURE__ */ new WeakMap();
  function specOf(page, i, lang) {
    let m = specCache.get(page);
    if (!m) specCache.set(page, m = /* @__PURE__ */ new Map());
    const key = `${lang}|${i}`;
    const hit = m.get(key);
    if (hit !== void 0) return hit;
    const spec = makeSpec(page, i, lang);
    m.set(key, spec);
    return spec;
  }
  function makeSpec(page, i, lang) {
    const e = page.entries[i];
    const corpus = buildCorpus(page, lang);
    let built = corpus.build([i], "any");
    if (built.unresolved.length) built = corpus.build(withSame(page, i), "any");
    if (built.unresolved.length || !built.usedTokens.length) return null;
    const l = entryLines(e, lang);
    const extra = REORDERED[e.id]?.[lang];
    const lines = [...l.texts, ...l.alts, ...extra ? [extra] : []];
    const tokens = built.usedTokens.flatMap((t) => t.split("|"));
    const shapes = [];
    for (const line of lines) {
      const at = line.indexOf("#");
      if (at < 0) continue;
      let found = false;
      for (const token of tokens) {
        const pos = new RegExp(token, "i").exec(line)?.index;
        if (pos === void 0) continue;
        found = true;
        const side = pos < at ? "before" : pos === at + 1 ? "join" : "after";
        const unit = line.slice(at + 1, at + (side === "before" && line[at + 1] === " " ? 3 : 2));
        if (!unit.trim() && side === "before") return null;
        const same = shapes.find((s) => s.side === side && s.unit === unit);
        if (!same) shapes.push({ side, unit, tokens: [token] });
        else if (!same.tokens.includes(token)) same.tokens.push(token);
      }
      if (!found) return null;
    }
    if (!shapes.length) return null;
    const ones = lines.filter((t) => !t.includes("#") && !/(^|[^0-9])1([^0-9]|$)/.test(t));
    return {
      shapes,
      one: ones.some((t) => ONE_WORD[lang].re.test(t)),
      oneLines: ones.filter((t) => !ONE_WORD[lang].re.test(t))
    };
  }
  function valueFragment(page, i, v, lang, compact = false) {
    const op = rangeOp(v);
    const spec = specOf(page, i, lang);
    if (!op || !spec) return null;
    const range = { min: op === "le" ? void 0 : v.min, max: op === "ge" ? void 0 : v.max };
    const short = compact && (range.min ?? 0) <= domainMax(DIGITS);
    let num = short ? rangeRegex(range, { digits: DIGITS }) : readableRangeRegex(range, { digits: DIGITS, open: op === "ge" });
    if (!num) return null;
    const hasOne = (range.min ?? 0) <= 1 && (range.max ?? 1) >= 1;
    if (hasOne && spec.one) num = `(${num}|${ONE_WORD[lang].frag})`;
    const parts = spec.shapes.map((s) => {
      const list = s.side === "join" ? s.tokens.map((t) => t.slice(s.unit.length)) : s.tokens;
      const token = list.length > 1 ? `(${list.join("|")})` : list[0];
      const value2 = `${num}${compact ? RANGE_TEXT_SHORT : RANGE_TEXT}`;
      const unit = escapeText(s.unit);
      if (s.side === "before") return `${token}${op === "ge" ? ".*" : "(.*[^0-9])?"}${value2}${unit}`;
      const left = op === "ge" ? "" : "(^|[^0-9])";
      return s.side === "join" ? `${left}${value2}${unit}${token ? ` *${token}` : ""}` : `${left}${value2}${unit}.*${token}`;
    });
    if (hasOne) parts.push(...spec.oneLines.map((t) => escapeText(t)));
    return parts.length > 1 ? `(${parts.join("|")})` : parts[0];
  }
  function ownLinesOf(page, i, lang) {
    return new Set(withSame(page, i).flatMap((k) => {
      const l = entryLines(page.entries[k], lang);
      return [...l.texts, ...l.alts, ...l.hidden];
    }));
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/combine.ts
  function quoteIfNeeded2(term) {
    return term.includes(" ") || term.startsWith("!") ? `"${term}"` : term;
  }
  function escapeTerm(s) {
    const t = s.replace(/"/g, "").trim().replace(/[\\^$.|?*+()[\]{}]/g, (c) => "\\" + c);
    return t.startsWith("!") ? "\\" + t : t;
  }
  function modQuery(mode, tokens) {
    if (!tokens.length) return "";
    if (mode === "all") return tokens.map(quoteIfNeeded2).join(" ");
    return `"${mode === "none" ? "!" : ""}${tokens.join("|")}"`;
  }
  var unionCache = [];
  function unionCorpus(pages, lang) {
    if (pages.length === 1) {
      const p = pages[0];
      return { pages, lang, corpus: buildCorpus(p, lang), offsets: [0], owner: p.entries.map((e) => [p.id, e.id]) };
    }
    const hit = unionCache.find((u2) => u2.lang === lang && u2.pages.length === pages.length && u2.pages.every((p, i) => p === pages[i]));
    if (hit) return hit;
    const entries = [];
    const owner = [];
    const offsets = [];
    const amb = { lines: [], nameLeft: [], nameRight: [] };
    for (const p of pages) {
      offsets.push(entries.length);
      for (const d of p.entries) {
        const l = entryLines(d, lang);
        entries.push({ id: `${p.id}:${d.id}`, texts: l.texts, hidden: l.hidden, ...l.alts.length ? { alts: l.alts } : {} });
        owner.push([p.id, d.id]);
      }
      const a = pageAmbient(p, lang);
      amb.lines.push(...a.lines ?? []);
      amb.nameLeft.push(...a.nameLeft ?? []);
      amb.nameRight.push(...a.nameRight ?? []);
    }
    const u = { pages, lang, corpus: new Corpus(entries, amb), offsets, owner };
    unionCache.unshift(u);
    if (unionCache.length > 4) unionCache.pop();
    return u;
  }
  var SAMPLES = ["1", "5", "10", "16", "20", "30", "50", "80", "100", "150", "300"];
  function instantiate(line) {
    return line.includes("#") ? SAMPLES.map((s) => line.replace(/#/g, s)) : [line];
  }
  function safeRegExp(src) {
    try {
      return new RegExp(src, "i");
    } catch {
      return null;
    }
  }
  function mergeConditions(lang, rows, guardPages, algoTerms, algoFrags, perPage, conflicts) {
    if (!rows.length) return false;
    const first = rows[0].e;
    const nRarity = first.input.kind === "rarity" ? first.input.options.length : 0;
    const merged = { rarity: [], corruption: "" };
    let restricted = false;
    let clash = false;
    let firstRestrict = null;
    let firstCorrupt = null;
    for (const r of rows) {
      const ch = r.choice;
      if (ch.rarity.length && ch.rarity.length < nRarity) {
        if (!restricted) {
          merged.rarity = [...ch.rarity];
          restricted = true;
          firstRestrict = r;
        } else {
          const keep = merged.rarity.filter((id) => ch.rarity.includes(id));
          if (!keep.length && !clash) {
            clash = true;
            conflicts.push({ kind: "conditionClash", page: r.page, entry: r.e.id, text: `${firstRestrict.text} ↔ ${r.text}` });
          }
          merged.rarity = keep;
        }
      }
      if (ch.corruption) {
        if (!merged.corruption) {
          merged.corruption = ch.corruption;
          firstCorrupt = r;
        } else if (merged.corruption !== ch.corruption && !clash) {
          clash = true;
          conflicts.push({ kind: "conditionClash", page: r.page, entry: r.e.id, text: `${firstCorrupt.text} ↔ ${r.text}` });
        }
      }
    }
    if (clash) return true;
    const glines = [];
    let itemText = false;
    for (const gp of guardPages) {
      itemText || (itemText = (gp.kind ?? "mods") === "mods");
      const raw = [];
      for (const d of gp.entries) {
        const l = entryLines(d, lang);
        raw.push(...l.texts, ...l.hidden, ...l.alts);
      }
      const a = pageAmbient(gp, lang);
      raw.push(...a.lines ?? [], ...a.nameLeft ?? [], ...a.nameRight ?? []);
      for (const l of raw) for (const t of instantiate(l)) glines.push({ text: t, raw: l });
    }
    const guard = {
      itemText,
      hits: (frag) => {
        const re = safeRegExp(frag);
        if (!re) return true;
        return glines.some((gl) => !first.ownLine?.(gl.raw) && re.test(gl.text));
      }
    };
    const ts = first.condTerms(merged, lang, guardPages.length ? guard : null);
    if (!ts) return false;
    const hasRarity = restricted && merged.rarity.length > 0;
    const puts = ts.map((f, k) => {
      const isRarity = hasRarity && k === 0;
      const at = (isRarity ? firstRestrict : firstCorrupt) ?? rows[0];
      return { f, at, atIdx: rows.indexOf(at), rarity: isRarity };
    });
    puts.sort((a, b) => {
      if (a.at.termPos !== b.at.termPos) return b.at.termPos - a.at.termPos;
      if (a.atIdx !== b.atIdx) return b.atIdx - a.atIdx;
      return a.rarity === b.rarity ? 0 : a.rarity ? 1 : -1;
    });
    for (const u of puts) {
      const q = quoteIfNeeded2(u.f);
      if (algoTerms.includes(q)) continue;
      algoTerms.splice(Math.min(u.at.termPos, algoTerms.length), 0, q);
      const c = perPage[u.at.perPage];
      c.fragments.splice(Math.min(u.at.fragPos, c.fragments.length), 0, u.f);
      c.length += charCount(q) + 1;
      algoFrags.push({ page: u.at.page, entry: u.at.e.id, frag: u.f, own: first.ownLine });
    }
    return false;
  }
  function combine(input) {
    const r = combineWith(input, false);
    const valued = r.length > r.limit && input.pages.some((s) => !isAlgoPage(s.page) && splitValued(s.page, s.picks, s.values, input.lang).valued.length > 0);
    return valued ? combineWith(input, true) : r;
  }
  function combineWith(input, compact) {
    const { lang, mode } = input;
    const need = mode === "any" ? sanitizeNeed(input.need) : 1;
    const followGroups = /* @__PURE__ */ new Map();
    const anyTokens = [];
    const anyValues = [];
    const soloFrags = [];
    const allTerms = [];
    const algoTerms = [];
    const noneTokens = [];
    const modTokens = [];
    const perPage = [];
    const conflicts = [];
    const corpusSels = [];
    const corpusUnresolved = [];
    const corpusValued = [];
    const tokenPages = [];
    const algoFrags = [];
    let limit = 250;
    const condRows = [];
    const guardPages = [];
    for (const sel of input.pages) if (!isAlgoPage(sel.page) && !guardPages.includes(sel.page)) guardPages.push(sel.page);
    for (const sel of input.pages) {
      const picks = [...new Set(sel.picks)].filter((i) => Number.isInteger(i) && i >= 0 && i < sel.page.entries.length).sort((a, b) => a - b);
      if (!picks.length) continue;
      limit = Math.min(limit, sel.page.limit || 250);
      const kind = sel.page.kind ?? "mods";
      if (isAlgoPage(sel.page)) {
        const frags = [];
        const joined = /* @__PURE__ */ new Set();
        const groups = /* @__PURE__ */ new Map();
        let bad2 = 0;
        for (const i of picks) {
          const e = sel.page.entries[i];
          const v = sel.values?.[e.id] ?? e.input.def;
          if (e.condTerms) {
            if (!e.terms?.(v, lang)) {
              bad2++;
              conflicts.push({ kind: "invalid", page: sel.page.id, entry: e.id, text: e[lang][0] ?? e.id });
              continue;
            }
            condRows.push({
              e,
              page: sel.page.id,
              choice: parseRarityChoice(v.choice),
              text: rarityConditionText(e, v, lang) ?? "",
              termPos: algoTerms.length,
              perPage: perPage.length,
              fragPos: frags.length
            });
            continue;
          }
          let ts;
          if (e.terms) ts = e.terms(v, lang);
          else {
            const f = e.fragment(v, lang);
            ts = f ? [f] : null;
          }
          if (!ts?.length) {
            bad2++;
            conflicts.push({ kind: "invalid", page: sel.page.id, entry: e.id, text: e[lang][0] ?? e.id });
            continue;
          }
          const follow = mode === "any" && !!e.followMode && !e.terms;
          if (follow && sel.page.sectionOf) {
            const f = ts[0];
            if (!anyValues.includes(f)) {
              anyValues.push(f);
              frags.push(f);
              joined.add(f);
              algoFrags.push({ page: sel.page.id, entry: e.id, frag: f, own: e.ownLine });
            }
            continue;
          }
          const group = follow ? "followMode" : e.anyGroup;
          if (group && !e.terms) {
            const f = ts[0];
            const g = groups.get(group);
            if (!g) {
              groups.set(group, { term: algoTerms.length, frag: frags.length, parts: [f] });
              frags.push(f);
              algoTerms.push(quoteIfNeeded2(f));
            } else if (!g.parts.includes(f)) {
              g.parts.push(f);
              frags[g.frag] = g.parts.join("|");
              algoTerms[g.term] = quoteIfNeeded2(frags[g.frag]);
            }
            algoFrags.push({ page: sel.page.id, entry: e.id, frag: f, own: e.ownLine });
            continue;
          }
          for (const f of ts) {
            if (algoTerms.includes(quoteIfNeeded2(f))) continue;
            frags.push(f);
            algoTerms.push(quoteIfNeeded2(f));
            algoFrags.push({ page: sel.page.id, entry: e.id, frag: f, own: e.ownLine });
          }
        }
        const fg = groups.get("followMode");
        if (fg) followGroups.set(algoTerms[fg.term], fg.parts);
        perPage.push({
          id: sel.page.id,
          kind,
          picked: picks.length,
          unresolved: bad2,
          fragments: frags,
          length: frags.reduce((n, f) => n + charCount(joined.has(f) ? f : quoteIfNeeded2(f)) + 1, 0)
        });
        continue;
      }
      if (!isCorpusPage(sel.page)) continue;
      const { plain, valued } = splitValued(sel.page, picks, sel.values, lang);
      const corpus = buildCorpus(sel.page, lang);
      const solo = need > 1 ? plain.filter((i) => isSolo(sel.page, i, sel.values)) : [];
      const r = corpus.build(solo.length ? plain.filter((i) => !solo.includes(i)) : plain, need > 1 ? "all" : mode);
      const rs = solo.length ? corpus.build(solo, "all") : null;
      const unresolved = [...r.unresolved, ...rs?.unresolved ?? []];
      const soloUsed = [...rs?.usedTokens ?? []];
      const valueFrags = [];
      let bad = 0;
      for (const i of valued) {
        const e = sel.page.entries[i];
        const f = valueFragment(sel.page, i, sel.values[e.id], lang, compact);
        if (!f) {
          bad++;
          conflicts.push({ kind: "invalid", page: sel.page.id, entry: e.id, text: entryLines(e, lang).texts[0] ?? e.id });
          continue;
        }
        const own = ownLinesOf(sel.page, i, lang);
        const to = need > 1 && isSolo(sel.page, i, sel.values) ? soloUsed : valueFrags;
        if (!to.includes(f)) to.push(f);
        algoFrags.push({ page: sel.page.id, entry: e.id, frag: f, own: (l) => own.has(l) });
      }
      corpusSels.push({ page: sel.page, picks: plain });
      corpusValued.push(valued);
      if (r.usedTokens.length || valueFrags.length || soloUsed.length) tokenPages.push(sel.page);
      corpusUnresolved.push(unresolved);
      modTokens.push(...r.usedTokens, ...rs?.usedTokens ?? []);
      soloFrags.push(...soloUsed);
      const counted = [...r.usedTokens, ...valueFrags];
      const used = [...soloUsed, ...counted];
      if (mode === "any") anyTokens.push(...counted);
      else if (mode === "none") noneTokens.push(...used);
      else allTerms.push(...used.map(quoteIfNeeded2));
      perPage.push({
        id: sel.page.id,
        kind,
        picked: picks.length,
        unresolved: unresolved.length + bad,
        fragments: used,
        length: used.reduce((n, t) => n + charCount(mode === "all" ? quoteIfNeeded2(t) : t) + 1, 0)
      });
    }
    const condClash = mergeConditions(lang, condRows, guardPages, algoTerms, algoFrags, perPage, conflicts);
    const custom = (input.custom ?? []).map((t) => ({ text: t, term: escapeTerm(t), unverified: true })).filter((c) => c.term);
    const excludes = (input.excludes ?? []).map((t) => ({ text: t, token: escapeTerm(t) })).filter((x) => x.token);
    noneTokens.push(...excludes.map((x) => x.token));
    const cls = sharedClassTerm(tokenPages, lang);
    const shared = cls && algoTerms.some((t) => !t.startsWith('"!') && t.toLowerCase().includes(cls)) ? null : cls;
    const classTerm = shared ? `"${shared}"` : null;
    const terms = [];
    const anyFrags = [...anyTokens, ...anyValues];
    let tooMany = false;
    if (need > 1) {
      const expand = (frags, solo = []) => {
        const gs = soloGroups(frags, solo, need);
        if (gs) return gs.map((g) => g.length > 1 ? `"${g.join("|")}"` : quoteIfNeeded2(g[0]));
        tooMany = true;
        conflicts.push({ kind: "tooMany", text: `${need} / ${frags.length}` });
        return [];
      };
      const anyTerms = expand(anyFrags, soloFrags);
      terms.push(...anyTerms, ...allTerms, ...algoTerms.flatMap((t) => followGroups.has(t) ? expand(followGroups.get(t)) : [t]));
      const times = anyFrags.length ? anyTerms.length * (anyFrags.length - Math.min(need, anyFrags.length) + 1) / anyFrags.length : 0;
      const inAny = new Set(anyFrags);
      const inSolo = new Set(soloFrags);
      for (const c of perPage) for (const f of c.fragments) if (inSolo.has(f) || inAny.has(f)) c.length += ((inSolo.has(f) ? anyTerms.length : times) - 1) * (charCount(f) + 1);
    } else {
      if (anyFrags.length) terms.push(`"${anyFrags.join("|")}"`);
      terms.push(...allTerms, ...algoTerms);
    }
    if (classTerm) terms.push(classTerm);
    terms.push(...custom.map((c) => quoteIfNeeded2(c.term)));
    if (noneTokens.length) terms.push(`"!${noneTokens.join("|")}"`);
    const query = condClash || tooMany ? "" : terms.join(" ");
    const verifyQuery = modQuery(mode, modTokens);
    let check = { ok: true, missing: [], extra: [], ambient: [] };
    if (corpusSels.length) {
      const u = unionCorpus(corpusSels.map((s) => s.page), lang);
      const selected = [];
      corpusSels.forEach((s, k) => {
        for (const i of s.picks) selected.push(u.offsets[k] + i);
      });
      check = u.corpus.verify(selected, verifyQuery);
      const unresolvedSet = /* @__PURE__ */ new Set();
      corpusSels.forEach((s, k) => {
        for (const i of corpusUnresolved[k]) unresolvedSet.add(u.offsets[k] + i);
      });
      for (const i of check.extra) {
        const [page, entry] = u.owner[i];
        conflicts.push({ kind: "extra", page, entry, text: u.corpus.at(i).texts[0] ?? entry });
      }
      for (const i of check.missing) {
        if (unresolvedSet.has(i)) continue;
        const [page, entry] = u.owner[i];
        conflicts.push({ kind: "missing", page, entry, text: u.corpus.at(i).texts[0] ?? entry });
      }
      for (const a of check.ambient) conflicts.push({ kind: "ambient", text: a });
      let linesMemo = null;
      const getLines = () => {
        if (linesMemo) return linesMemo;
        const out = [];
        for (let i = 0; i < u.corpus.size(); i++) {
          const e = u.corpus.at(i);
          for (const l of [...e.texts, ...e.hidden ?? []]) for (const t of instantiate(l)) out.push({ idx: i, text: t, raw: l });
        }
        return linesMemo = out;
      };
      for (const f of algoFrags) {
        if (f.frag.startsWith("!")) continue;
        const re = safeRegExp(f.frag);
        if (!re) continue;
        const hit = getLines().find((l) => re.test(l.text) && !f.own?.(l.raw));
        if (hit) conflicts.push({ kind: "fragment", page: f.page, entry: f.entry, text: `${f.frag} ⇐ ${hit.text}` });
      }
      if (mode !== "none") {
        const picked = new Set(selected);
        corpusValued.forEach((v, k) => {
          for (const i of v) picked.add(u.offsets[k] + i);
        });
        for (const x of excludes) {
          const re = safeRegExp(x.token);
          if (!re) continue;
          const hit = getLines().find((l) => picked.has(l.idx) && re.test(l.text));
          if (hit) {
            const [page, entry] = u.owner[hit.idx];
            conflicts.push({ kind: "exclude", page, entry, text: `${x.text} ⇐ ${hit.text}` });
          }
        }
      }
    }
    const length = charCount(query);
    return {
      query,
      length,
      limit,
      perPage,
      custom,
      excludes,
      verifyQuery,
      customLength: custom.reduce((n, c) => n + charCount(quoteIfNeeded2(c.term)) + 1, 0),
      excludesLength: excludes.reduce((n, x) => n + charCount(x.token) + 1, 0),
      classTerm,
      check,
      conflicts,
      ok: conflicts.length === 0 && check.missing.length === 0
    };
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/share.ts
  var SHARE_VERSION = 2;
  var SHARE_MAX_CODE_CHARS = 4 * 1024 * 1024;
  var SHARE_MAX_JSON_BYTES = 8 * 1024 * 1024;
  var READABLE_VERSIONS = [1, 2];
  var isObj4 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
  var KNOWN = /* @__PURE__ */ new Set(["v", "game", "mode", "need", "pages", "sections", "numeric", "custom", "excludes"]);
  function strList(v, where, warnings) {
    if (v === void 0) return [];
    if (!Array.isArray(v)) {
      warnings.push(`${where} 不是陣列,已忽略`);
      return [];
    }
    const out = v.filter((x) => typeof x === "string");
    if (out.length !== v.length) warnings.push(`${where} 有 ${v.length - out.length} 個非字串值,已忽略`);
    return out;
  }
  function migrateShareSections(s) {
    for (const [sec, host] of Object.entries(SECTION_HOSTS)) {
      if (s.pages[sec]) {
        if (s.pages[sec].length) s.sections[host] = unionKeys(s.sections[host], s.pages[sec]);
        delete s.pages[sec];
      }
      if (s.numeric[sec]) {
        s.numeric[host] = { ...s.numeric[host] ?? {}, ...s.numeric[sec] };
        delete s.numeric[sec];
      }
    }
  }
  function normalizeShareState(raw, requireVersion = true) {
    if (!isObj4(raw)) throw new Error("分享碼內容不是物件");
    const warnings = [];
    if (requireVersion && !READABLE_VERSIONS.includes(raw.v)) throw new Error(`分享碼版本不符(${String(raw.v)},本版只認 ${READABLE_VERSIONS.join(" / ")})`);
    const game = raw.game;
    if (game !== "poe1" && game !== "poe2") throw new Error(`分享碼的遊戲不明(${String(game)})`);
    let mode = "any";
    if (raw.mode === "any" || raw.mode === "all" || raw.mode === "none") mode = raw.mode;
    else if (raw.mode !== void 0) warnings.push(`mode「${String(raw.mode)}」不認得,改用 any`);
    const pages = {};
    if (raw.pages !== void 0) {
      if (!isObj4(raw.pages)) warnings.push("pages 不是物件,已忽略");
      else for (const [id, keys] of Object.entries(raw.pages)) pages[id] = strList(keys, `pages.${id}`, warnings);
    }
    const sections = {};
    if (raw.sections !== void 0) {
      if (!isObj4(raw.sections)) warnings.push("sections 不是物件,已忽略");
      else for (const [id, keys] of Object.entries(raw.sections)) sections[id] = strList(keys, `sections.${id}`, warnings);
    }
    const numeric = {};
    if (raw.numeric !== void 0) {
      if (!isObj4(raw.numeric)) warnings.push("numeric 不是物件,已忽略");
      else {
        for (const [pid, ents] of Object.entries(raw.numeric)) {
          if (!isObj4(ents)) {
            warnings.push(`numeric.${pid} 不是物件,已忽略`);
            continue;
          }
          const m = {};
          for (const [eid, val] of Object.entries(ents)) {
            const v = sanitizeValue(val);
            if (v) m[eid] = v;
            else warnings.push(`numeric.${pid}.${eid} 不是物件,已忽略`);
          }
          numeric[pid] = m;
        }
      }
    }
    for (const k of Object.keys(raw)) if (!KNOWN.has(k) && !(k === "id" || k === "name" || k === "desc")) warnings.push(`未知欄位「${k}」已忽略`);
    migrateShareSections({ pages, sections, numeric });
    return {
      state: {
        v: 2,
        game,
        mode,
        ...mode === "any" && sanitizeNeed(raw.need) > 1 ? { need: sanitizeNeed(raw.need) } : {},
        pages,
        sections,
        numeric,
        custom: strList(raw.custom, "custom", warnings),
        excludes: strList(raw.excludes, "excludes", warnings)
      },
      warnings
    };
  }
  function streamCtor(name) {
    const C = globalThis[name];
    if (!C) throw new Error(`這個環境沒有 ${name}`);
    return C;
  }
  async function pipe(bytes, ts, maxOut = Infinity) {
    const w = ts.writable.getWriter();
    w.write(bytes).catch(() => {
    });
    w.close().catch(() => {
    });
    const r = ts.readable.getReader();
    const chunks = [];
    let total = 0;
    for (; ; ) {
      const { done, value: value2 } = await r.read();
      if (done) break;
      if (value2) {
        chunks.push(value2);
        total += value2.length;
        if (total > maxOut) {
          r.cancel?.().catch(() => {
          });
          throw new Error(`解壓後超過 ${maxOut} 位元組`);
        }
      }
    }
    const out = new Uint8Array(total);
    let off = 0;
    for (const c of chunks) {
      out.set(c, off);
      off += c.length;
    }
    return out;
  }
  var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  function base64url(bytes) {
    let s = "";
    for (let i = 0; i < bytes.length; i += 3) {
      const n = bytes[i] << 16 | (bytes[i + 1] ?? 0) << 8 | (bytes[i + 2] ?? 0);
      s += B64[n >> 18 & 63] + B64[n >> 12 & 63];
      if (i + 1 < bytes.length) s += B64[n >> 6 & 63];
      if (i + 2 < bytes.length) s += B64[n & 63];
    }
    return s;
  }
  function fromBase64url(s) {
    const clean = s.replace(/[\s=]/g, "").replace(/\+/g, "-").replace(/\//g, "_");
    const out = [];
    let buf = 0;
    let bits = 0;
    for (const ch of clean) {
      const v = B64.indexOf(ch);
      if (v < 0) throw new Error(`分享碼含有不合法字元「${ch}」`);
      buf = buf << 6 | v;
      bits += 6;
      if (bits >= 8) {
        bits -= 8;
        out.push(buf >> bits & 255);
      }
    }
    return Uint8Array.from(out);
  }
  function textEncoder() {
    const C = globalThis.TextEncoder;
    return new C();
  }
  function textDecoder() {
    const C = globalThis.TextDecoder;
    return new C("utf-8", { fatal: true });
  }
  async function encodeShare(state) {
    const doc = {
      v: 2,
      game: state.game,
      mode: state.mode,
      ...state.need && state.need > 1 ? { need: state.need } : {},
      pages: state.pages,
      sections: state.sections,
      numeric: state.numeric,
      custom: state.custom,
      excludes: state.excludes
    };
    return await gzipBase64url(JSON.stringify(doc));
  }
  async function gzipBase64url(json) {
    const gz = await pipe(textEncoder().encode(json), new (streamCtor("CompressionStream"))("gzip"));
    return base64url(gz);
  }
  async function gunzipBase64url(code, label = "分享碼") {
    const text = code.trim();
    if (!text) throw new Error(`${label}是空的`);
    if (text.length > SHARE_MAX_CODE_CHARS) throw new Error(`${label}太長(${text.length} 字元)`);
    let json;
    try {
      json = textDecoder().decode(await pipe(fromBase64url(text), new (streamCtor("DecompressionStream"))("gzip"), SHARE_MAX_JSON_BYTES));
    } catch (e) {
      throw new Error(`${label}無法解壓縮(${e instanceof Error ? e.message : String(e)})`);
    }
    try {
      return JSON.parse(json);
    } catch {
      throw new Error(`${label}內容不是 JSON`);
    }
  }
  async function decodeShare(code) {
    return normalizeShareState(await gunzipBase64url(code, "分享碼"), true);
  }
  function resolveState(s, pages) {
    const out = { picks: {}, values: {}, missed: 0, unknownPages: [] };
    const mine = pages.filter((p) => p.game === s.game);
    for (const [id, keys] of Object.entries(s.pages)) {
      const page = mine.find((p) => p.id === id);
      if (!page) {
        out.unknownPages.push(id);
        out.missed += keys.length;
        continue;
      }
      const r = applyPageKeys(page, keys);
      out.picks[id] = r.picked;
      out.missed += r.missed;
      if (isValuePage(page)) {
        out.values[id] = Object.fromEntries(r.picked.map((i) => [page.entries[i].id, { ...s.numeric[id]?.[page.entries[i].id] ?? {} }]));
      }
    }
    for (const [host, keys] of Object.entries(s.sections ?? {})) {
      const sec = sectionPageOf(mine, host);
      if (!sec) {
        if (!out.unknownPages.includes(host)) out.unknownPages.push(host);
        out.missed += keys.length;
        continue;
      }
      const r = applyPageKeys(sec, keys);
      out.picks[sec.id] = r.picked;
      out.missed += r.missed;
    }
    for (const [id, ents] of Object.entries(s.numeric)) {
      const sec = sectionPageOf(mine, id);
      const own = mine.find((p) => p.id === id);
      const targets = sec ? [sec, ...own && isAlgoPage(own) ? [own] : []] : own ? [own] : [];
      if (!targets.length) {
        if (!out.unknownPages.includes(id)) out.unknownPages.push(id);
        continue;
      }
      for (const page of targets) {
        const m = {};
        for (const [eid, v] of Object.entries(ents)) {
          const i = isAlgoPage(page) ? algoEntryIndex(page, eid) : -1;
          if (i >= 0) m[page.entries[i].id] = { ...v };
        }
        out.values[page.id] = m;
      }
    }
    return out;
  }
  function parseTemplates(input) {
    const doc = typeof input === "string" ? JSON.parse(input) : input;
    if (!isObj4(doc) || !Array.isArray(doc.templates)) throw new Error("templates.json 缺少 templates 陣列");
    const templates = [];
    const errors = [];
    for (const t of doc.templates) {
      try {
        if (!isObj4(t) || typeof t.id !== "string" || !t.id) throw new Error("缺 id");
        const name = isObj4(t.name) ? t.name : {};
        const desc = isObj4(t.desc) ? t.desc : {};
        const { state, warnings } = normalizeShareState(t, false);
        if (warnings.length) throw new Error(warnings.join(";"));
        templates.push({
          id: t.id,
          game: state.game,
          name: { zh: String(name.zh ?? t.id), en: String(name.en ?? name.zh ?? t.id) },
          desc: { zh: String(desc.zh ?? ""), en: String(desc.en ?? desc.zh ?? "") },
          state
        });
      } catch (e) {
        errors.push(`範本 ${isObj4(t) ? String(t.id) : "?"}:${e instanceof Error ? e.message : String(e)}`);
      }
    }
    return { templates, errors };
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/embed.ts
  function savedPicksOf(page, s) {
    const hostId = isSectionPage(page) ? page.sectionOf : page.id;
    const saved = s.current.find((p) => p.page === hostId);
    if (!saved) return null;
    return isSectionPage(page) ? applyPageKeys(page, saved.num ?? []) : applyPageKeys(page, saved.keys, saved.alt);
  }
  function valuesOfPage(values, pageId) {
    return values[numericKeyOf(pageId)];
  }
  function combineSels(pages, picks, values, only) {
    return combineOrder(pages, only).map((p) => ({ page: p, picks: [...picks[p.id] ?? []], values: valuesOfPage(values, p.id) })).filter((s) => only !== void 0 || s.picks.length > 0);
  }
  function mergeSels(pages, picks, values, currentId) {
    const all = combineSels(pages, picks, values);
    const plan = planMerge(currentId, all.map((s) => s.page.id));
    const picked = all.filter((s) => plan.merged.includes(s.page.id));
    const sels = [];
    for (const s of picked) {
      const hostId = isSectionPage(s.page) ? s.page.sectionOf : null;
      if (hostId && !plan.merged.includes(hostId)) {
        const host = pages.find((p) => p.id === hostId);
        if (host && !isAlgoPage(host)) sels.push({ page: host, picks: [], values: valuesOfPage(values, host.id) });
      }
      sels.push(s);
    }
    return { sels, picked, skippedPages: plan.skippedPages };
  }
  function modValuesOf(page, picked, values) {
    if (!isValuePage(page)) return null;
    const cur = valuesOfPage(values, page.id) ?? {};
    const m = {};
    for (const i of picked) {
      const id = page.entries[i].id;
      if (rangeOp(cur[id]) || cur[id]?.solo) m[id] = { ...cur[id] };
    }
    return Object.keys(m).length ? m : null;
  }
  function bookmarkBodyOf(pages, page, picks, values, meta) {
    const own = [...picks[page.id] ?? []];
    const k = pageKeysOf(page, own);
    const body = { page: page.id, game: meta.game, mode: meta.mode, lang: meta.lang, keys: k.keys, alt: k.alt };
    if (meta.mode === "any" && (meta.need ?? 1) > 1) body.need = meta.need;
    if (isAlgoPage(page)) {
      const m = {};
      const cur = valuesOfPage(values, page.id) ?? {};
      for (const i of own) {
        const e = page.entries[i];
        m[e.id] = { ...cur[e.id] ?? e.input.def };
      }
      if (own.length) body.numeric = m;
    }
    const mods = modValuesOf(page, own, values);
    if (mods) body.numeric = mods;
    const sec = sectionPageOf(pages, page);
    const secPicked = sec ? [...picks[sec.id] ?? []] : [];
    if (sec && secPicked.length) {
      const cur = valuesOfPage(values, sec.id) ?? {};
      const m = {};
      for (const i of secPicked) {
        const e = sec.entries[i];
        m[e.id] = { ...cur[e.id] ?? e.input.def };
      }
      body.num = pageKeysOf(sec, secPicked).keys;
      body.numeric = { ...body.numeric ?? {}, ...m };
    }
    if (!body.keys.length && !body.num) return null;
    return body;
  }
  function bookmarkApplyOf(pages, b) {
    const target = pages.find((p) => p.id === b.page);
    if (!target) return null;
    let page = target;
    let keys = b.keys;
    let alt = b.alt;
    let num = b.num;
    if (isSectionPage(target)) {
      const host = pages.find((p) => p.id === target.sectionOf);
      if (!host) return null;
      num = [...b.keys];
      keys = [];
      alt = [];
      page = host;
    }
    const out = { page, picks: {}, values: {}, missed: 0 };
    const r = applyPageKeys(page, keys, alt);
    out.picks[page.id] = r.picked;
    out.missed += r.missed;
    const sec = sectionPageOf(pages, page);
    if (sec) {
      const rs = applyPageKeys(sec, num ?? []);
      out.picks[sec.id] = rs.picked;
      out.missed += rs.missed;
      if (b.numeric && num?.length) out.values[numericKeyOf(sec.id)] = remapAlgoValues(sec, b.numeric);
    }
    if (isValuePage(page) && r.picked.length) {
      const m = { ...out.values[page.id] ?? {} };
      for (const i of r.picked) {
        const id = page.entries[i].id;
        m[id] = { ...b.numeric?.[id] ?? {} };
      }
      out.values[page.id] = m;
    }
    if (b.numeric && isAlgoPage(page)) {
      const m = { ...out.values[page.id] ?? {}, ...remapAlgoValues(page, b.numeric) };
      for (const k of Object.keys(m)) {
        const i = algoEntryIndex(page, k);
        if (i >= 0 && page.entries[i].id !== k) delete m[k];
      }
      out.values[page.id] = m;
    }
    return out;
  }
  function shareStateOf(game, pages, picks, values, rest) {
    const s = { v: 2, game, mode: rest.mode, pages: {}, sections: {}, numeric: {}, custom: [...rest.custom], excludes: [...rest.excludes] };
    if (rest.mode === "any" && (rest.need ?? 1) > 1) s.need = rest.need;
    for (const p of pages) {
      if (p.game !== game) continue;
      const pk = [...picks[p.id] ?? []];
      if (!pk.length) continue;
      const keys = pageKeysOf(p, pk).keys;
      if (isSectionPage(p)) s.sections[p.sectionOf] = keys;
      else s.pages[p.id] = keys;
      if (isAlgoPage(p)) {
        const cur = valuesOfPage(values, p.id) ?? {};
        const m = {};
        for (const i of pk) {
          const e = p.entries[i];
          m[e.id] = { ...cur[e.id] ?? e.input.def };
        }
        s.numeric[numericKeyOf(p.id)] = { ...s.numeric[numericKeyOf(p.id)] ?? {}, ...m };
      }
      const mods = modValuesOf(p, pk, values);
      if (mods) s.numeric[p.id] = { ...s.numeric[p.id] ?? {}, ...mods };
    }
    return s;
  }
  function resolvedValues(values) {
    const out = {};
    for (const [id, m] of Object.entries(values)) out[numericKeyOf(id)] = { ...out[numericKeyOf(id)] ?? {}, ...m };
    return out;
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/quick.ts
  function bookmarkQuery(pages, b) {
    if (isCustomBookmark(b)) {
      const query = b.keys[0] ?? "";
      return { query, length: charCount(query), limit: CUSTOM_BOOKMARK_LIMIT, missed: 0 };
    }
    const a = bookmarkApplyOf(pages, b);
    if (!a) return null;
    const r = combine({ lang: b.lang, mode: b.mode, need: b.need, pages: combineSels(pages, a.picks, a.values, a.page.id) });
    return { query: r.query, length: r.length, limit: r.limit, missed: a.missed, page: a.page };
  }
  var CUSTOM_BOOKMARK_PAGE = "@custom";
  var CUSTOM_BOOKMARK_LIMIT = 250;
  function isCustomBookmark(b) {
    return b.page === CUSTOM_BOOKMARK_PAGE;
  }
  function customBookmark(game, name, text) {
    const n = name.trim();
    const q = text.replace(/[\r\n\t]+/g, " ").trim();
    if (!n || !q) return null;
    return { name: n, page: CUSTOM_BOOKMARK_PAGE, game, mode: "any", lang: "zh", keys: [q], alt: [] };
  }
  function bookmarkHotkeys(bookmarks) {
    const out = [];
    bookmarks.forEach((b, index) => {
      const hk = typeof b.hotkey === "string" ? b.hotkey.trim() : "";
      if (!hk || !b.game || !b.name) return;
      out.push({ index, name: b.name, game: b.game, hotkey: hk });
    });
    return out;
  }
  function quickBookmarks(bookmarks, game) {
    return bookmarks.map((b, index) => ({ index, b })).filter((x) => x.b.game === game);
  }
  function findBookmark(bookmarks, ref) {
    const at = bookmarks[ref.index];
    if (at && at.name === ref.name && (!ref.game || at.game === ref.game)) return ref.index;
    return bookmarks.findIndex((b) => b.name === ref.name && (!ref.game || b.game === ref.game));
  }

  // ../../../tmp/ref/exile-appraiser/regex/src/bookmarks-share.ts
  var BOOKMARK_PACK_KIND = "regex-bookmarks";
  var BOOKMARK_PACK_VERSION = 1;
  var isObj5 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
  var GAMES = ["poe1", "poe2"];
  function packBookmark(b) {
    return {
      name: b.name,
      page: b.page,
      game: b.game,
      mode: b.mode,
      lang: b.lang,
      keys: [...b.keys],
      alt: [...b.alt],
      ...b.need && b.need > 1 ? { need: b.need } : {},
      ...b.numeric && Object.keys(b.numeric).length ? { numeric: b.numeric } : {},
      ...b.num?.length ? { num: [...b.num] } : {},
      ...b.folder ? { folder: b.folder } : {}
    };
  }
  function canonicalBookmarkPackJson(pack) {
    return JSON.stringify({
      kind: BOOKMARK_PACK_KIND,
      v: BOOKMARK_PACK_VERSION,
      folders: {
        poe1: pack.folders.poe1.map((f) => ({ name: f.name, collapsed: f.collapsed === true })),
        poe2: pack.folders.poe2.map((f) => ({ name: f.name, collapsed: f.collapsed === true }))
      },
      bookmarks: pack.bookmarks.map(packBookmark)
    });
  }
  async function encodeBookmarks(pack) {
    return await gzipBase64url(canonicalBookmarkPackJson(pack));
  }
  function normalizeBookmarkPack(raw) {
    if (!isObj5(raw)) throw new Error("書籤包內容不是物件");
    if (raw.kind !== BOOKMARK_PACK_KIND) throw new Error(`不是書籤包(kind = ${String(raw.kind)})`);
    if (raw.v !== BOOKMARK_PACK_VERSION) throw new Error(`書籤包版本不符(${String(raw.v)},本版只認 ${BOOKMARK_PACK_VERSION})`);
    const warnings = [];
    const folders = { poe1: [], poe2: [] };
    const rawFolders = raw.folders;
    if (rawFolders !== void 0 && !isObj5(rawFolders)) warnings.push("folders 不是物件,已忽略");
    for (const g of GAMES) {
      const list = isObj5(rawFolders) ? rawFolders[g] : void 0;
      if (list === void 0) continue;
      if (!Array.isArray(list)) {
        warnings.push(`folders.${g} 不是陣列,已忽略`);
        continue;
      }
      const seen = /* @__PURE__ */ new Set();
      list.forEach((f, i) => {
        const name = isObj5(f) && typeof f.name === "string" ? normalizeFolderName(f.name) : "";
        if (!name) {
          warnings.push(`folders.${g}[${i}] 沒有名稱,已略過`);
          return;
        }
        if (seen.has(name)) return;
        seen.add(name);
        folders[g].push({ name, collapsed: isObj5(f) && f.collapsed === true });
      });
    }
    const bookmarks = [];
    if (raw.bookmarks !== void 0 && !Array.isArray(raw.bookmarks)) warnings.push("bookmarks 不是陣列,已忽略");
    const rawBookmarks = Array.isArray(raw.bookmarks) ? raw.bookmarks : [];
    rawBookmarks.forEach((b, i) => {
      let rec;
      try {
        rec = parseBookmark(b);
      } catch (e) {
        warnings.push(`bookmarks[${i}] 欄位型別不符(${e instanceof Error ? e.message : String(e)}),已略過`);
        return;
      }
      if (!rec) {
        warnings.push(`bookmarks[${i}] 缺名稱 / 頁 / 鍵,已略過`);
        return;
      }
      if (rec.game !== "poe1" && rec.game !== "poe2") {
        warnings.push(`bookmarks[${i}]「${rec.name}」沒有遊戲,已略過`);
        return;
      }
      delete rec.hotkey;
      const folder = normalizeFolderName(rec.folder ?? "");
      if (folder) {
        rec.folder = folder;
        if (!folders[rec.game].some((f) => f.name === folder)) folders[rec.game].push({ name: folder, collapsed: false });
      } else {
        delete rec.folder;
      }
      bookmarks.push(rec);
    });
    for (const k of Object.keys(raw)) if (!["kind", "v", "folders", "bookmarks"].includes(k)) warnings.push(`未知欄位「${k}」已忽略`);
    return { pack: { kind: BOOKMARK_PACK_KIND, v: BOOKMARK_PACK_VERSION, folders, bookmarks }, warnings };
  }
  async function decodeBookmarks(code) {
    return normalizeBookmarkPack(await gunzipBase64url(code, "書籤包"));
  }
  var slotKey = (game, folder, name) => `${game}\0${folder}\0${name}`;
  function mergeBookmarks(s, pack) {
    const folders = { poe1: s.folders.poe1.map((f) => ({ ...f })), poe2: s.folders.poe2.map((f) => ({ ...f })) };
    const foldersCreated = [];
    for (const g of GAMES) {
      for (const f of pack.folders[g]) {
        if (folders[g].some((x) => x.name === f.name)) continue;
        folders[g].push({ name: f.name, collapsed: f.collapsed === true });
        foldersCreated.push({ game: g, name: f.name });
      }
    }
    const taken = new Set(s.bookmarks.map((b) => slotKey(b.game, b.folder ?? "", b.name)));
    const bookmarks = s.bookmarks.map((b) => ({ ...b }));
    const added = [];
    for (const src of pack.bookmarks) {
      const game = src.game;
      const folder = src.folder ?? "";
      let name = src.name;
      for (let n = 2; taken.has(slotKey(game, folder, name)); n++) name = `${src.name} (${n})`;
      taken.add(slotKey(game, folder, name));
      const b = { ...src, name, keys: [...src.keys], alt: [...src.alt] };
      delete b.hotkey;
      if (src.numeric) b.numeric = { ...src.numeric };
      if (src.num) b.num = [...src.num];
      if (!folder) delete b.folder;
      if (folder && !folders[game].some((x) => x.name === folder)) {
        folders[game].push({ name: folder, collapsed: false });
        foldersCreated.push({ game, name: folder });
      }
      bookmarks.push(b);
      added.push({ game, folder, name, originalName: src.name });
    }
    const state = { ...s, bookmarks, folders };
    normalizeFolders(state);
    return { state, added, renamed: added.filter((a) => a.name !== a.originalName), foldersCreated };
  }
  function bookmarkMissed(pages, b) {
    if (isCustomBookmark(b)) return 0;
    const a = bookmarkApplyOf(pages, b);
    return a ? a.missed : b.keys.length + (b.num?.length ?? 0);
  }
  return __toCommonJS(index_exports);
})();
