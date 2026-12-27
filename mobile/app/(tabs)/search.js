import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { search, TOTAL } from '../../src/quran';
import VerseCard from '../../src/VerseCard';
import { useTheme } from '../../src/theme';

export default function Search() {
  const t = useTheme();
  const [q, setQ] = useState('');
  const [hits, setHits] = useState([]);
  const onChange = (v) => { setQ(v); setHits(search(v)); };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }} edges={['bottom']}>
      <ScrollView contentContainerStyle={st.wrap} keyboardShouldPersistTaps="handled">
        <TextInput
          style={[st.input, { backgroundColor: t.surface, borderColor: t.line, color: t.ink }]}
          placeholder="Search the translation… e.g. mercy, patience"
          placeholderTextColor={t.ink3}
          value={q} onChangeText={onChange} autoCorrect={false}
        />
        {q.length >= 2 && (
          <Text style={[st.meta, { color: t.ink3 }]}>{hits.length ? `${hits.length}${hits.length >= 100 ? '+ ' : ' '}match${hits.length > 1 ? 'es' : ''}` : 'No matches.'}</Text>
        )}
        {hits.map((a) => <VerseCard key={a.reference} ayah={a} />)}
        {q.length < 2 && <Text style={[st.empty, { color: t.ink3 }]}>Search {TOTAL} ayahs by any word in the translation.</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}
const st = StyleSheet.create({
  wrap: { padding: 16 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, marginBottom: 12 },
  meta: { fontSize: 13, marginBottom: 14 },
  empty: { textAlign: 'center', paddingVertical: 36, fontSize: 15 },
});
