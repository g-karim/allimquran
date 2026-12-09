"""Import the available Ibn Uthaymin text from Quranpedia book 27804."""

import argparse
import gzip
import hashlib
import json
import re
from collections import defaultdict
from html.parser import HTMLParser
from pathlib import Path


class TextOnly(HTMLParser):
	def __init__(self):
		super().__init__(convert_charrefs=True)
		self.parts = []
		self.skip = 0

	def handle_starttag(self, tag, attrs):
		if tag in {"script", "style", "iframe", "object"}:
			self.skip += 1
		if not self.skip and tag in {"br", "p", "div", "tr"}:
			self.parts.append("\n")
		if not self.skip and tag == "td":
			self.parts.append("\t")

	def handle_endtag(self, tag):
		if tag in {"script", "style", "iframe", "object"}:
			self.skip = max(0, self.skip - 1)
		if not self.skip and tag in {"p", "div", "tr", "table"}:
			self.parts.append("\n")

	def handle_data(self, text):
		if not self.skip:
			self.parts.append(text)


def plain_text(html):
	parser = TextOnly()
	parser.feed(html)
	parser.close()
	return re.sub(r"\n[ \t\n]*\n", "\n\n", "".join(parser.parts).replace("\r", "\n")).strip()


def build(source, destination):
	raw = source.read_bytes()
	data = json.loads(gzip.decompress(raw))
	if data["book"]["id"] != 27804 or data["book"]["author"]["id"] != 13670:
		raise ValueError("Expected Quranpedia book 27804 by Ibn Uthaymin")
	version = data["license"]["version"]
	if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", version):
		raise ValueError("Missing source version")
	chapters = defaultdict(list)
	seen = set()
	empty_anchors = []
	for row in data["ayahs"]:
		surah, ayah = row["surah"], row["ayah"]
		if type(surah) is not int or type(ayah) is not int or not 1 <= surah <= 114 or not 1 <= ayah <= 286:
			raise ValueError("Invalid source anchor")
		if (surah, ayah) in seen:
			raise ValueError("Duplicate source anchor")
		seen.add((surah, ayah))
		passages = []
		for item in row["content"]:
			text = plain_text(item["text"])
			if not text:
				continue
			passages.append({"text": text, "part": item["part"], "page": item["page"]})
		if not passages:
			empty_anchors.append(f"{surah}:{ayah}")
			continue
		chapters[surah].append({"ayah": ayah, "passages": passages})
	if not chapters:
		raise ValueError("Empty source")
	destination.mkdir(parents=True, exist_ok=True)
	manifest = {
		"schema": 1,
		"source": "https://quranpedia.net/book/27804",
		"download": "https://api.quranpedia.net/dumps/tafsir-book-27804.json.gz",
		"source_version": version,
		"source_sha256": hashlib.sha256(raw).hexdigest(),
		"book": data["book"],
		"license": data["license"],
		"coverage": "Partial export. Exact source anchors only; no inferred verse ranges.",
		"empty_source_anchors": empty_anchors,
		"surahs": {},
	}
	for surah, entries in sorted(chapters.items()):
		entries.sort(key=lambda row: row["ayah"])
		result = {"schema": 1, "book": 27804, "version": version, "surah": surah, "entries": entries}
		payload = json.dumps(result, ensure_ascii=False, indent=2) + "\n"
		(destination / f"{surah}.json").write_text(payload, encoding="utf-8")
		manifest["surahs"][str(surah)] = {
			"anchors": [row["ayah"] for row in entries],
			"sha256": hashlib.sha256(payload.encode()).hexdigest(),
		}
	(destination / "manifest.json").write_text(
		json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
	)
	print(f"Built {len(chapters)} surahs, {len(seen) - len(empty_anchors)} nonempty anchors; version {version}")


if __name__ == "__main__":
	parser = argparse.ArgumentParser(description=__doc__)
	parser.add_argument("dump", type=Path)
	parser.add_argument(
		"--output", type=Path,
		default=Path(__file__).resolve().parents[1] / "allimquran/public/data/ibn-uthaymin",
	)
	args = parser.parse_args()
	build(args.dump, args.output)
