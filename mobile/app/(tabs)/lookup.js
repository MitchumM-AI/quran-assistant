import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { lookup } from '../../src/quran';
import VerseCard from '../../src/VerseCard';
import { useTheme } from '../../src/theme';

export default function Lookup() {
  const t = useTheme();
  const [q, setQ] = useState('');
  const [ayah, setAyah] = useState(undefined);
  const run = () => setAyah(lookup(q));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }} edges={['bottom']}>
      <ScrollView contentContainerStyle={st.wrap} keyboardShouldPersistTaps="handled">
        <View style={st.row}>
          <TextInput
            style={[st.input, { backgroundColor: t.surface, borderColor: t.line, color: t.ink }]}
            placeholder="2:255, Al-Baqarah 255, 1:1"
            placeholderTextColor={t.ink3}
            value={q} onChangeText={setQ} onSubmitEditing={run} autoCorrect={false} returnKeyType="go"
          />
          <TouchableOpacity style={[st.btn, { backgroundColor: t.accent }]} onPress={run}>
            <Text style={st.btnTxt}>Go</Text>
          </TouchableOpacity>
        </View>
        {ayah && <VerseCard ayah={ayah} />}
        {ayah === null && <Text style={[st.empty, { color: t.ink3 }]}>Couldn't read that reference. Try 2:255 or Al-Baqarah 255.</Text>}
        {ayah === undefined && <Text style={[st.empty, { color: t.ink3 }]}>Enter a verse reference to look it up.</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}
const st = StyleSheet.create({
  wrap: { padding: 16 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  input: { flex: 1, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  btn: { borderRadius: 12, paddingHorizontal: 20, justifyContent: 'center' },
  btnTxt: { color: '#fff', fontWeight: '600', fontSize: 16 },
  empty: { textAlign: 'center', paddingVertical: 36, fontSize: 15 },
});
