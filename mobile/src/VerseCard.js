import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from './theme';

/* Renders ONE ayah. The arabic and translation come straight from the data
 * record passed in — this component never alters verse text. */
export default function VerseCard({ ayah }) {
  const t = useTheme();
  if (!ayah) return null;
  return (
    <View style={[s.card, { backgroundColor: t.surface, borderColor: t.line }]}>
      <Text style={[s.ref, { color: t.accent }]}>{ayah.reference}</Text>
      <Text style={[s.ar, { color: t.ink }]}>{ayah.arabic}</Text>
      <Text style={[s.tr, { color: t.ink }]}>{ayah.translation}</Text>
      <View style={s.srcRow}>
        <View style={[s.dot, { backgroundColor: t.accent2 }]} />
        <Text style={[s.src, { color: t.ink3 }]}>Rendered verbatim · Saheeh International</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 14, padding: 18, marginBottom: 12 },
  ref: { fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 12 },
  ar: { fontSize: 26, lineHeight: 50, textAlign: 'right', writingDirection: 'rtl', marginBottom: 14 },
  tr: { fontSize: 17, lineHeight: 27 },
  srcRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  dot: { width: 7, height: 7, borderRadius: 4, marginRight: 6 },
  src: { fontSize: 12 },
});
