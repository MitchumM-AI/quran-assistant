"""
verify_counts.py — Verify quran.json against the canonical Hafs ayah counts.
Author: M-TECH AI
Purpose: Find any missing, extra, or misnumbered ayahs before publishing.
         Compares per-surah counts against the standard 6,236-ayah Hafs mushaf.

Usage:
    python verify_counts.py

Reads quran.json in the same folder. Prints a per-surah discrepancy report.
"""

import json
import os
import sys

# Canonical ayah count per surah — Hafs 'an 'Asim, the global standard.
# Index 0 = Surah 1 (Al-Fatihah), ... index 113 = Surah 114 (An-Nas).
# Al-Fatihah = 7 (Basmalah counted as ayah 1). Total = 6236.
HAFS_COUNTS = [
    7, 286, 200, 176, 120, 165, 206, 75, 129, 109,
    123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
    112, 78, 118, 64, 77, 227, 93, 88, 69, 60,
    34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
    54, 53, 89, 59, 37, 35, 38, 29, 18, 45,
    60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
    14, 11, 11, 18, 12, 12, 30, 52, 52, 44,
    28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
    29, 19, 36, 25, 22, 17, 19, 26, 30, 20,
    15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
    11, 8, 3, 9, 5, 4, 7, 3, 6, 3,
    5, 4, 5, 6,
]

TOTAL_EXPECTED = sum(HAFS_COUNTS)  # 6236


def main():
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "quran.json")
    if not os.path.exists(path):
        # fall back to current directory
        path = "quran.json"
    if not os.path.exists(path):
        print("ERROR: quran.json not found. Run build_json.py first.")
        sys.exit(1)

    with open(path, "r", encoding="utf-8") as f:
        ayahs = json.load(f)

    print(f"Total ayahs in quran.json: {len(ayahs)}")
    print(f"Total expected (Hafs):     {TOTAL_EXPECTED}")
    print(f"Difference:                {len(ayahs) - TOTAL_EXPECTED}")
    print("-" * 55)

    # Count how many ayahs we have per surah number
    counts = {}
    for a in ayahs:
        sn = a.get("surah_number")
        counts[sn] = counts.get(sn, 0) + 1

    problems = []
    for i, expected in enumerate(HAFS_COUNTS):
        surah_num = i + 1
        got = counts.get(surah_num, 0)
        if got != expected:
            problems.append((surah_num, expected, got))

    if not problems:
        print("All 114 surahs match the canonical Hafs counts exactly.")
    else:
        print(f"{'Surah':<8}{'Expected':<12}{'Got':<8}{'Diff':<8}")
        for surah_num, expected, got in problems:
            diff = got - expected
            sign = f"+{diff}" if diff > 0 else str(diff)
            print(f"{surah_num:<8}{expected:<12}{got:<8}{sign:<8}")

    # Also flag any surah numbers present in data that shouldn't exist
    extra_surahs = [sn for sn in counts if sn is None or sn < 1 or sn > 114]
    if extra_surahs:
        print("\nUnexpected surah numbers found in data:")
        for sn in extra_surahs:
            print(f"  surah_number = {sn}: {counts[sn]} ayahs")

    # For each problem surah, show which ayah numbers are present so gaps are visible
    if problems:
        print("\n--- Detail for mismatched surahs ---")
        for surah_num, expected, got in problems:
            nums = sorted(
                a["ayah_number"] for a in ayahs
                if a.get("surah_number") == surah_num and a.get("ayah_number")
            )
            # find gaps
            full = set(range(1, expected + 1))
            present = set(nums)
            missing = sorted(full - present)
            extra = sorted(present - full)
            print(f"\nSurah {surah_num}: expected 1..{expected}, have {len(nums)} ayahs")
            if missing:
                print(f"  MISSING ayah numbers: {missing}")
            if extra:
                print(f"  EXTRA ayah numbers:   {extra}")
            # detect duplicates
            seen = {}
            for n in nums:
                seen[n] = seen.get(n, 0) + 1
            dupes = {n: c for n, c in seen.items() if c > 1}
            if dupes:
                print(f"  DUPLICATE ayah numbers: {dupes}")


if __name__ == "__main__":
    main()