# Ibn Uthaymin reader

The existing `/learn?view=tafsir` view now includes a separately attributed Arabic reader for Ibn Uthaymin. It follows the selected Quran reference when that reference changes and also provides independent surah/ayah controls for the available source material. It supports ayah and surah reading, four-entry pagination, bounded lazy loading, empty-source states, retry and Russian/English/Arabic controls.

The owner approved adding the available commentary with an explicit incomplete-coverage label. Quranpedia book 27804 supplies 1,154 nonempty entries across 32 surahs; the one empty exported anchor (81:29) is excluded and recorded. No Arabic source is translated or generated. The source supplies no printed pages or edition details, so the reader shows source anchors and does not fabricate bibliographic precision. See the [dataset notice](../allimquran/public/data/ibn-uthaymin/README.md) for the full provenance, license and rebuild procedure.

Ash-Shura is not in this export. The reader links explicitly to the owner's full Khzanah volume and the wider external commentary collection. Missing bundled text is not a claim that the author never explained that surah or ayah. Existing Adwa al-Bayan cards and their assistant keep their own attribution and are not fed Ibn Uthaymin text.

## Integration and installation

This is an independent change against `main` at `24a9b74403ee8052f325dba3511d5442fd4d00c6`, verified unchanged on 2026-12-09. It does not include or modify the work in PR #11. Both changes add to the existing tafsir page; when integrating them, retain both mounts and source sections and resolve any textual overlap rather than replacing one reader with the other.

After review, use the normal source preflight and migration workflow in [deployment.md](deployment.md). Publish the new CSS/JS and the 33 JSON assets through the normal application asset process, and synchronize the source-managed learn page. No new schema, package dependency, secret, configuration or manual database edit is needed. Preserve the existing source-drift guard; reconcile any deployed layout changes before synchronization.

Only the maintainer performs merge and production deployment. Neither was performed in this task. A full local application installation and live migration were not run because the approved runtime manifest was not supplied. Existing source/setup guard unit tests use mocks and do not substitute for that integration check.

## Validation

- 94 Node tests passed, including seven new tests for coverage/checksums, missing anchors, source validation, bounded cache, stale responses and error recovery.
- 20 Python source/setup tests passed; one private snapshot test skipped.
- All 43 standalone/inline JavaScript syntax checks passed.
- Every nonempty Arabic passage was compared with the official input after the documented text-only conversion. No passages were truncated or inferred.
- Browser review uses the actual canonical learn HTML/CSS/JavaScript with a local asset server, a synthetic guest-context response and blocked external traffic. It verifies the new reader, not live accounts or remote Quran APIs. Screenshots and scenario results accompany the review.

Remaining maintainer checks: normal installation/migration on the approved isolated site, real Quran selection outside the local fallback catalogue, compatibility with other pending page PRs, and qualified source/edition review. External providers' future availability and later corrections are not guaranteed by this static import.

Browser checks passed for RU/EN/AR through the app language switch at 390px and 1366px, Arabic RTL, missing 99:8, empty 81:29, surah pagination, unavailable 42:5, the Khzanah link, and network error/retry. No JavaScript page errors or panel horizontal overflow were observed. All three external source links returned HTTP 200; Tafsir.app required a retry after an initial connection reset. All 33 generated JSON files reproduced byte for byte.

Review images: [Russian mobile](images/ibn-uthaymin/mobile-ru.png), [Arabic mobile](images/ibn-uthaymin/mobile-ar.png), [English desktop](images/ibn-uthaymin/desktop-en.png). These are full component captures in the actual page; existing fixed navigation may appear within a tall capture.

Reproduce browser checks with an existing Playwright installation and Chrome:

```sh
node scripts/check_ibn_uthaymin_browser.cjs
```

The script serves only local source/assets on `127.0.0.1:18609`, substitutes a guest-context fixture and blocks outbound browser traffic. It closes the server and browser after the run. `ALLIM_PLAYWRIGHT` may point to an existing Playwright module; `ALLIM_UTHAYMIN_ARTIFACT_DIR` chooses the output directory.
