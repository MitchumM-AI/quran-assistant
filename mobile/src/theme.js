import { useColorScheme } from 'react-native';

const light = {
  bg: '#faf8f3', surface: '#ffffff', ink: '#1a1f1c', ink2: '#54605a', ink3: '#8a948e',
  line: '#e5e0d6', accent: '#0f6e56', accent2: '#1d9e75', accentSoft: '#e1f5ee',
};
const dark = {
  bg: '#12140f', surface: '#1b1e18', ink: '#eef0e9', ink2: '#b4bbb2', ink3: '#7e867c',
  line: '#2c3129', accent: '#5dcaa5', accent2: '#9fe1cb', accentSoft: '#04342c',
};

export function useTheme() {
  const scheme = useColorScheme();
  return scheme === 'dark' ? dark : light;
}
