"""
title: Quran Exact Lookup
author: M-TECH AI
description: Returns exact Quran translations directly from source data. Zero LLM involvement in translation output. Saheeh International.
version: 5.0
license: MIT
repository: https://github.com/MitchumM-AI/quran-assistant

Loads from quran.json (6,236 ayahs, Saheeh International, Hafs numbering).
Portable: finds its data relative to this file, or via QURAN_DATA env var.
No hardcoded paths — runs on any machine.
"""

import re
import os
import json
from typing import Optional

# --- Data location resolution (portable) ---
# Priority:
#   1. QURAN_DATA environment variable (full path to quran.json)
#   2. quran.json next to this file
#   3. ../data/quran.json  (repo layout: tool at root, data in /data)
def _resolve_data_path() -> Optional[str]:
    env = os.environ.get("QURAN_DATA")
    if env and os.path.exists(env):
        return env
    here = os.path.dirname(os.path.abspath(__file__))
    candidates = [
        os.path.join(here, "quran.json"),
        os.path.join(here, "data", "quran.json"),
        os.path.join(here, "..", "data", "quran.json"),
    ]
    for c in candidates:
        if os.path.exists(c):
            return os.path.abspath(c)
    return None


# Verses permanently blocked from all results. Use sparingly.
EXCLUDED_REFERENCES = set()

# Prophetic address triggers — if found in translation, mandatory WHY flag is injected.
PROPHETIC_ADDRESS_TRIGGERS = ["[O Muhammad]", "[O Prophet]"]
PROPHETIC_FLAG = (
    "NOTE: This verse was revealed addressing the Prophet \uFDFA directly. "
    "Scholars extend its meaning to believers generally. "
    "Your WHY field MUST open with: "
    "\"Revealed to the Prophet \uFDFA \u2014 scholars extend this to believers generally:\""
)

# Context notes — injected when a specific verse is returned to guide correct selection.
CONTEXT_NOTES = {
    "2:177": (
        "SELECTION NOTE: This verse's primary subject is a comprehensive definition "
        "of righteousness — covering belief, charity, zakah, keeping promises, AND patience. "
        "Only select it when the user's question is about righteousness, faith, or what it "
        "means to be a true believer. Do NOT select it as a patience-only verse."
    ),
}


class Tools:
    def __init__(self):
        self.index = []
        self._load_index()

    def _load_index(self):
        path = _resolve_data_path()
        if not path:
            return
        try:
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
            # Normalize into the internal record shape used by search
            for a in data:
                ref = a.get("reference", "").strip()
                trans = a.get("translation", "").strip()
                if ref and trans:
                    self.index.append(
                        {
                            "reference": ref,
                            "surah": a.get("surah", ""),
                            "translation": trans,
                            "arabic": a.get("arabic", ""),
                            "lookup_keys": a.get("lookup_keys", []),
                        }
                    )
        except Exception:
            self.index = []

    def _is_excluded(self, reference: str) -> bool:
        for excl in EXCLUDED_REFERENCES:
            if excl in reference:
                return True
        return False

    def _get_context_note(self, reference: str) -> Optional[str]:
        for ref_key, note in CONTEXT_NOTES.items():
            if ref_key in reference:
                return note
        return None

    def _build_ayah_block(self, ayah: dict) -> str:
        lines = []
        lines.append(f"REFERENCE: {ayah['reference']}")
        lines.append(f"TRANSLATION: {ayah['translation']}")
        for trigger in PROPHETIC_ADDRESS_TRIGGERS:
            if trigger in ayah["translation"]:
                lines.append(f"FLAG: {PROPHETIC_FLAG}")
                break
        note = self._get_context_note(ayah["reference"])
        if note:
            lines.append(f"FLAG: {note}")
        return "\n".join(lines)

    def _search(self, query: str, top_k: int = 5) -> list:
        stopwords = {
            "i", "am", "going", "through", "alot", "right", "now", "and",
            "want", "to", "revert", "the", "quran", "for", "spiritual",
            "guidance", "which", "surahs", "can", "help", "me", "a", "an",
            "in", "of", "my", "with", "that", "this", "is", "it", "be",
            "do", "not", "or", "but", "so", "we", "our", "you", "tell",
            "about", "what", "does", "say", "find", "please", "give",
            "show", "from", "have", "been", "will", "they", "their", "them",
        }
        expansions = {
            "tawakkul": ["rely", "reliance", "trust", "relies", "sufficient", "tawakkul"],
            "sabr": ["patient", "patience", "persevere", "steadfast", "sabr"],
            "hardship": ["hardship", "burden", "test", "trial", "difficulty", "distress", "poverty"],
            "patience": ["patient", "patience", "persevere", "steadfast"],
            "death": ["death", "die", "deceased", "soul", "hereafter"],
            "forgiveness": ["forgive", "forgiveness", "pardon", "mercy", "repent", "sins"],
            "gratitude": ["grateful", "gratitude", "thankful", "thanks", "shukr"],
            "shukr": ["grateful", "gratitude", "thankful", "thanks", "shukr"],
            "thankfulness": ["grateful", "gratitude", "thankful", "thanks", "shukr"],
            "prayer": ["prayer", "pray", "salah", "worship", "prostrate"],
            "family": ["family", "parents", "mother", "father", "children", "spouse"],
            "wealth": ["wealth", "money", "provision", "rizq", "sustenance"],
            "fear": ["fear", "afraid", "anxiety", "worry", "dread"],
            "hope": ["hope", "mercy", "rahma", "grace", "compassion"],
            "dua": ["invoke", "invocation", "supplication", "supplicate", "call upon", "respond", "near", "call on"],
            "supplication": ["invoke", "invocation", "supplication", "supplicate", "call upon", "respond", "near"],
            "invoke": ["invoke", "invocation", "supplication", "supplicate", "call upon", "respond"],
            "knowledge": ["knowledge", "learn", "wisdom", "understand", "ilm"],
            "jannah": ["paradise", "garden", "jannah", "hereafter", "reward"],
            "marriage": ["marry", "marriage", "wife", "husband", "spouse", "wed"],
            "rizq": ["provision", "sustenance", "provide", "rizq", "wealth", "bounty"],
            "tawbah": ["repent", "repentance", "forgive", "return", "tawbah", "sins"],
            "zakat": ["zakat", "charity", "give", "spend", "sadaqah", "alms"],
            "quran": ["recite", "revelation", "scripture", "book", "verse", "ayah"],
            "prophet": ["prophet", "messenger", "muhammad", "ibrahim", "moses", "jesus"],
            "parents": ["parents", "mother", "father", "birr", "respect", "kindness"],
        }
        words = re.findall(r"\b\w+\b", query.lower())
        keywords = [w for w in words if w not in stopwords and len(w) > 3]
        expanded = list(keywords)
        for kw in keywords:
            if kw in expansions:
                expanded.extend(expansions[kw])
        if not expanded:
            expanded = [w for w in words if len(w) > 2]
        scored = []
        for ayah in self.index:
            if self._is_excluded(ayah["reference"]):
                continue
            text = (ayah["translation"] + " " + ayah["reference"]).lower()
            score = sum(1 for k in expanded if k in text)
            if score > 0:
                scored.append((score, ayah))
        scored.sort(key=lambda x: x[0], reverse=True)
        return [a for _, a in scored[:top_k]]

    def search_quran(self, query: str) -> str:
        """
        ALWAYS call this function for every single Quran query without exception.
        Never skip this call even if previous results exist in context.
        Every new question requires a fresh call to this function.
        Search the Quran for Ayahs relevant to a question or topic.

        :param query: The question or topic to search for in the Quran
        :return: Exact translations from Quran source data
        """
        if not self.index:
            return (
                "Quran data not loaded. Ensure quran.json is present next to this "
                "tool, in a data/ subfolder, or set the QURAN_DATA environment variable."
            )
        results = self._search(query)
        if not results:
            return "No relevant Ayahs found. Try different keywords."
        lines = ["Here are the exact Ayahs from the Quran knowledge base:\n"]
        for ayah in results:
            lines.append(self._build_ayah_block(ayah))
            lines.append("")
        lines.append(
            "Use these exact translations in your response. Do not modify them."
        )
        return "\n".join(lines)

    def get_ayah(self, reference: str) -> str:
        """
        Get a specific Ayah by its exact reference number.
        Use when the user asks for a specific Surah and Ayah number.
        ALWAYS call this when a specific reference like '2:153' or 'Al-Baqarah 2:153' is mentioned.

        :param reference: Ayah reference such as '2:153' or 'Al-Baqarah 2:153'
        :return: Exact translation from Quran source data
        """
        if not self.index:
            return "Quran data not loaded."
        ref_clean = reference.lower().strip()
        for ayah in self.index:
            if self._is_excluded(ayah["reference"]):
                continue
            # match against reference and lookup keys
            haystack = (ayah["reference"] + " " + " ".join(ayah.get("lookup_keys", []))).lower()
            if ref_clean in haystack:
                return (
                    self._build_ayah_block(ayah)
                    + "\n\nUse this exact translation in your response."
                )
        return (
            f"Ayah '{reference}' not found. Try format: '2:153' or 'Al-Baqarah 2:153'"
        )