var AQMA_JOURNAL_MATCH = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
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

  // shared/journals.mjs
  var journals_exports = {};
  __export(journals_exports, {
    journalKeys: () => journalKeys,
    metricKey: () => metricKey,
    normalizeJournal: () => normalizeJournal
  });
  var normalizeJournal = (name) => String(name || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  function journalKeys(paper, aliases, archivedKey) {
    if (archivedKey) return [archivedKey];
    const ids = [paper.issn, ...paper.issns || []].filter(Boolean);
    const keys = [...ids.map((id) => aliases[normalizeJournal(id)]), ...ids, aliases[normalizeJournal(paper.venue)]];
    return [...new Set(keys.filter(Boolean))];
  }
  function metricKey(keys, journalName, state) {
    if (!state) return void 0;
    return keys.find((key) => Object.hasOwn(state.values, key)) || state.newNames?.[journalName];
  }
  return __toCommonJS(journals_exports);
})();
