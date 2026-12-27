import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ask, EXAMPLES } from '../../src/quran';
import VerseCard from '../../src/VerseCard';
import { useTheme } from '../../src/theme';

export default function Ask() {
  const t = useTheme();
  const [q, setQ] = useState('');
  const [res, setRes] = useState({ themes: [], ayahs: [] });
  const [searched, setSearched] = useState(false);

  const run = (text) => { const v = text ?? q; setQ(v); setRes(ask(v)); setSearched(true); };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }} edges={['bottom']}>
      <ScrollView contentContainerStyle={st.wrap} keyboardShouldPersistTaps="handled">
        <View style={st.row}>
          <TextInput
            style={[st.input, { backgroundColor: t.surface, borderColor: t.line, color: t.ink }]}
            placeholder="Describe what you're going through…"
            placeholderTextColor={t.ink3}
            value={q} onChangeText={setQ} onSubmitEditing={() => run()} returnKeyType="search"
          />
          <TouchableOpacity style={[st.btn, { backgroundColor: t.accent }]} onPress={() => run()}>
            <Text style={st.btnTxt}>Find</Text>
          </TouchableOpacity>
        </View>

        <View style={st.chips}>
          {EXAMPLES.map((ex) => (
            <TouchableOpacity key={ex} style={[st.chip, { backgroundColor: t.surface, borderColor: t.line }]} onPress={() => run(ex)}>
              <Text style={{ color: t.ink2, fontSize: 14 }}>{ex}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {res.themes.length > 0 && (
          <Text style={[st.meta, { color: t.ink3 }]}>Theme{res.themes.length > 1 ? 's' : ''}: {res.themes.join(' · ')}</Text>
        )}

        {res.ayahs.map((a) => <VerseCard key={a.reference} ayah={a} />)}

        {searched && res.ayahs.length === 0 && (
          <Text style={[st.empty, { color: t.ink3 }]}>Couldn't match that to a theme yet. Try words like stressed, grateful, grief, guidance — or use Search for a specific word.</Text>
        )}
        {!searched && (
          <Text style={[st.empty, { color: t.ink3 }]}>Describe a situation above, or tap an example, to find relevant ayahs.</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  wrap: { padding: 16 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  input: { flex: 1, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  btn: { borderRadius: 12, paddingHorizontal: 18, justifyContent: 'center' },
  btnTxt: { color: '#fff', fontWeight: '600', fontSize: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  chip: { borderWidth: 1, borderRadius: 100, paddingHorizontal: 13, paddingVertical: 8 },
  meta: { fontSize: 13, marginBottom: 14 },
  empty: { textAlign: 'center', paddingVertical: 36, fontSize: 15 },
});
