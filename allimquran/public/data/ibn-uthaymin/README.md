# Ibn Uthaymin: available Arabic commentary

This directory is a plain-text rendering of Quranpedia's official book **27804**, attributed by the provider to **Muhammad ibn Salih al-Uthaymin**. It is a partial collection, not a complete tafsir of the Quran and not a complete collection of everything the author published.

- [Source book](https://quranpedia.net/book/27804)
- [Official export](https://api.quranpedia.net/dumps/tafsir-book-27804.json.gz)
- Source build version: **2026-08-10**, downloaded 2026-12-09.
- Original compressed file SHA-256: `f4afffec0b508918628349212f63dbcaa552eb75dd736b7be229f99fbf76e33a`.
- 1,155 exported anchors, **1,154 nonempty entries**, 32 surahs. The provider's entry for **81:29 is empty** and is excluded explicitly in the manifest.
- Available surahs: **1, 2, 49, 50, 52–57, 78–99**. Availability of a surah does not mean every ayah has an independent entry. For example, 99:8 has no separate anchor, while the entry for 99:7 discusses both verses. The reader does not infer a verse range.
- The export gives no publisher, publication year or edition, and all printed page numbers are null. Those details are not invented. The UI cites source anchors instead of pretending they are printed pages.

`manifest.json` preserves the provider's metadata and full supplied license, credits Quranpedia.net and records checksums for all generated files. The supplied terms permit use in apps and require a source link and version when republishing downloadable datasets. Contemporary works remain the property of their authors/publishers. The root application MIT license does not relicense these texts. See [the provider's usage policy](https://quranpedia.net/api-docs#usage-policy).

HTML presentation is converted to text; Arabic characters, diacritics, footnote text and line breaks are retained. The browser renders `textContent`, never source HTML. No generated translation, new tafsir or reconstructed missing text is included. This import is a reproducibility check, not an independent scholarly verification of the edition.

The selected surah loads on demand; the reader caches at most three surahs and displays four source passages at a time without truncating them. JSON assets total approximately 4.4 MB. A missing surah or anchor is explicitly disclosed; no neighbouring passage or another author is silently substituted.

The owner's [Ash-Shura volume on Khzanah](https://khzanah.com/books/151163) and [other Ibn Uthaymin commentary on Tafsir.app](https://tafsir.app/ibn-uthaymeen) are external links only. They are not represented as part of this bundled collection, and Ash-Shura is not in this export.

## Rebuild

Download the official export to a local file, then run:

```sh
python3 scripts/import_ibn_uthaymin.py /path/to/tafsir-book-27804.json.gz
node --test tests/ibn-uthaymin.test.cjs
```

Before a later update, consult the changes endpoint in the manifest, inspect source/license changes, review excluded empty anchors, and update the reader's version, coverage/counts, this notice and tests together. Use a clean staging output directory for a changed coverage set, so removed surah files cannot remain accidentally. The current import is deterministic; it does not schedule network synchronization.
