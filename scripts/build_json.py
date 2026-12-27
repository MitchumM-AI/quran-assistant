"""
build_json.py — Convert quran_chunks/*.txt into a single quran.json
Author: M-TECH AI
Purpose: Package 6,134 individual Ayah chunk files into one structured JSON
         asset for the mobile app and web UI. Run once; commit the output.

Usage:
    python build_json.py

Expects chunk files in the CHUNKS_DIR below, one Ayah per .txt file.
Writes quran.json next to this script.
"""

import re
import os
import json
import sys

# Folder containing the 6,134 chunk .txt files
CHUNKS_DIR = r"C:\Users\mitch\Desktop\_The_Holy_Quran_AI_Project\quran_chunks"

# Output file
OUTPUT_FILE = "quran.json"

# Expected total — used as a sanity check
EXPECTED_COUNT = 6236


def parse_chunk(content: str) -> dict:
    """Extract all fields from one chunk file's text content."""

    def grab(label):
        # Matches "Label: value" up to end of line
        m = re.search(rf"^{re.escape(label)}:\s*(.+?)\s*$", content, re.MULTILINE)
        return m.group(1).strip() if m else ""

    reference = grab("Reference")
    surah = grab("Surah")
    surah_arabic = grab("Surah Arabic Name")
    surah_meaning = grab("Surah Meaning")
    revelation_type = grab("Revelation Type")
    ayah_number = grab("Ayah Number")
    arabic = grab("Arabic")
    translation = grab("English Translation")
    lookup_keys_raw = grab("Lookup Keys")

    # Split lookup keys on ";" into a clean list
    lookup_keys = [k.strip() for k in lookup_keys_raw.split(";") if k.strip()]

    # Parse surah:ayah numbers out of the reference, e.g. "Al-Fatihah (1:2)"
    surah_num, ayah_num = None, None
    ref_match = re.search(r"\((\d+):(\d+)\)", reference)
    if ref_match:
        surah_num = int(ref_match.group(1))
        ayah_num = int(ref_match.group(2))

    return {
        "reference": reference,
        "surah_number": surah_num,
        "ayah_number": int(ayah_number) if ayah_number.isdigit() else ayah_num,
        "surah": surah,
        "surah_arabic": surah_arabic,
        "surah_meaning": surah_meaning,
        "revelation_type": revelation_type.lower(),
        "arabic": arabic,
        "translation": translation,
        "lookup_keys": lookup_keys,
    }


def main():
    if not os.path.exists(CHUNKS_DIR):
        print(f"ERROR: Chunks folder not found at: {CHUNKS_DIR}")
        sys.exit(1)

    files = sorted(f for f in os.listdir(CHUNKS_DIR) if f.endswith(".txt"))
    print(f"Found {len(files)} .txt files in {CHUNKS_DIR}")

    ayahs = []
    skipped = []

    for fname in files:
        path = os.path.join(CHUNKS_DIR, fname)
        try:
            with open(path, "r", encoding="utf-8") as f:
                content = f.read()
            parsed = parse_chunk(content)
            # A valid ayah must have at least a reference and a translation
            if parsed["reference"] and parsed["translation"]:
                ayahs.append(parsed)
            else:
                skipped.append(fname)
        except Exception as e:
            skipped.append(f"{fname} ({e})")

    # Sort by surah then ayah for a clean, predictable order
    ayahs.sort(key=lambda a: (a["surah_number"] or 0, a["ayah_number"] or 0))

    # Write the JSON
    out_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), OUTPUT_FILE)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(ayahs, f, ensure_ascii=False, indent=1)

    print(f"\nParsed {len(ayahs)} ayahs")
    if skipped:
        print(f"Skipped {len(skipped)} files:")
        for s in skipped[:20]:
            print(f"  - {s}")
        if len(skipped) > 20:
            print(f"  ... and {len(skipped) - 20} more")

    print(f"\nWrote {out_path}")

    # Sanity check
    if len(ayahs) == EXPECTED_COUNT:
        print(f"COUNT OK: {len(ayahs)} == {EXPECTED_COUNT} expected")
    else:
        print(f"COUNT MISMATCH: got {len(ayahs)}, expected {EXPECTED_COUNT}")
        print("Review skipped files above before committing.")


if __name__ == "__main__":
    main()