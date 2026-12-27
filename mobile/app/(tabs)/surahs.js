import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SURAHS, surahAyahs } from '../../src/quran';
import VerseCard from '../../src/VerseCard';
import { useTheme } from '../../src/theme';

export default function Surahs() {
  const t = useTheme();
  const [open, setOpen] = useState(null); // surah num or null

  if (open) {
    const s = SURAHS.find((x) => x.num === open);
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }} edges={['bottom']}>
        <ScrollView contentContainerStyle={st.wrap}>
          <TouchableOpacity onPress={() => setOpen(null)}>
            <Text style={[st.back, { color: t.accent }]}>← All surahs</Text>
          </TouchableOpacity>
          <Text style={[st.h2, { color: t.ink }]}>{s.num}. {s.name}</Text>
          <Text style={[st.sub, { color: t.ink3 }]}>{s.meaning} · {s.type} · {s.count} ayahs</Text>
          {surahAyahs(open).map((a) => <VerseCard key={a.reference} ayah={a} />)}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }} edges={['bottom']}>
      <ScrollView contentContainerStyle={st.wrap}>
        {SURAHS.map((s) => (
          <TouchableOpacity key={s.num} style={[st.item, { backgroundColor: t.surface, borderColor: t.line }]} onPress={() => setOpen(s.num)}>
            <Text style={[st.n, { color: t.ink3 }]}>{s.num} · {s.type}</Text>
            <Text style={[st.nm, { color: t.ink }]}>{s.name}</Text>
            <Text style={[st.mn, { color: t.ink3 }]}>{s.meaning} · {s.count} ayahs</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
const st = StyleSheet.create({
  wrap: { padding: 16 },
  item: { borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 8 },
  n: { fontSize: 12 },
  nm: { fontSize: 16, fontWeight: '600', marginTop: 2 },
  mn: { fontSize: 12, marginTop: 2 },
  back: { fontSize: 16, fontWeight: '600', marginBottom: 8 },
  h2: { fontSize: 22, fontWeight: '600' },
  sub: { fontSize: 14, marginBottom: 14, marginTop: 2 },
});
