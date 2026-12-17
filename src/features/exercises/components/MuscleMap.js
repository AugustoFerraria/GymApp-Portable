import { StyleSheet, Text, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { useAppTheme } from '../../../shared/theme/ThemeContext';
import { typography } from '../../../shared/theme/design';
import { atlasEntry, atlasLabels } from '../domain/atlas';
import { MUSCLES, REGION, muscleNote } from '../domain/muscles';

const silhouette = 'M60 3 Q47 3 49 18 L51 26 54 30 53 36 38 42 Q22 42 21 63 L16 89 Q9 100 8 118 L3 129 6 140 11 138 14 125 25 105 34 83 38 74 43 101 38 125 Q31 141 38 175 L40 192 Q34 207 40 228 L43 245 36 255 37 259 51 258 52 246 51 232 55 210 53 191 58 161 60 149Z';
const shared = {
  neck: 'M54 29L60 33V43L54 37Z',
  sideDelt: 'M38 43Q23 41 22 65L26 62Q27 50 38 43Z',
  brachioradialis: 'M18 88L22 90Q19 102 10 117L9 115Q11 99 18 88Z',
  forearms: 'M22 90L26 92Q24 104 13 121L10 118Q19 104 22 90Z',
  abductors: 'M39 122L44 129 37 154Q33 139 39 122Z',
};
const front = {
  ...shared,
  frontDelt: 'M38 43Q28 49 26 62L35 59Q40 51 38 43Z',
  upperChest: 'M59 51Q49 44 40 46L36 56Q48 52 59 59Z',
  sternalChest: 'M59 59Q47 52 36 56L34 60Q39 75 59 68Z',
  biceps: 'M34 61Q23 65 21 80Q22 85 25 86Q33 80 34 61Z',
  brachialis: 'M21 76L18 87L26 90Q32 82 33 73Q29 82 24 85Q21 82 21 76Z',
  abs: 'M59 72L48 74 48 86 59 84ZM59 87L48 89 49 100 59 99ZM59 102L49 103 52 115 59 120Z',
  serratus: 'M36 65L46 71L41 72L47 75L42 76L47 80L39 77Z',
  coracobrachialis: 'M35 61L36 68L29 81L33 68Z',
  obliques: 'M39 77L45 81 47 109 43 105Z',
  transversus: 'M45 80L48 82 50 112 47 109Z',
  tensorFasciae: 'M39 119L43 120L39 136L36 141Z',
  hipFlexors: 'M43 107L51 116 55 124 45 119 41 116Z',
  quads: 'M45 126Q38 134 38 158L43 179 46 172Q45 147 45 126ZM45 126L52 138 47 173Q44 153 45 126ZM53 139Q50 155 47 175L51 184Q58 178 53 139Z',
  adductors: 'M46 120L59 129 58 155 54 141Z',
};
const back = {
  ...shared,
  gastrocnemius: 'M42 192Q35 205 42 219L46 214Q49 222 53 214L51 193Z',
  soleus: 'M40 217L46 215L53 216L47 238Z',
  rearDelt: 'M38 43Q27 50 26 62L35 60Q39 52 38 43Z',
  traps: 'M54 36L60 42V55L39 44Z',
  midBack: 'M40 46L60 55V78L47 64Z',
  lats: 'M36 65L47 67 58 79 52 99 42 89Z',
  supraspinatus: 'M39 46L46 52L38 51Z',
  infraspinatus: 'M38 52L46 54L48 63L36 59Z',
  teresMinor: 'M36 58L48 62L48 65L36 61Z',
  teresMajor: 'M35 61L48 65L46 68L35 65Z',
  anconeus: 'M19 86L24 90L18 94Z',
  peroneals: 'M39 198L38 209L42 226L42 241L37 220Q34 209 39 198Z',
  tibialisPosterior: 'M53 199L54 215L50 239L48 234L53 215Z',
  triceps: 'M31 62L22 66 18 86 22 89Q24 71 31 62Z',
  longTriceps: 'M34 61L31 62Q24 71 22 89L25 91Q36 75 34 61Z',
  lowerBack: 'M59 78L53 100 44 94 43 111 59 119Z',
  gluteusMedius: 'M39 121L43 111L54 116L45 119L38 130Z',
  glutes: 'M59 121Q49 112 41 125L37 134Q51 145 59 136Z',
  hamstrings: 'M38 137Q46 143 57 140L56 162 51 186 43 181Q36 166 38 137Z',
  adductors: 'M58 139L59 147 56 166Z',
};

function Figure({ areas, fill, onPick, outline, base }) {
  return (
    <Svg width="47%" height={216} viewBox="0 0 120 262" accessible={false}>
      {[false, true].map(mirror => (
        <G key={String(mirror)} transform={mirror ? 'translate(120 0) scale(-1 1)' : undefined}>
          <Path d={silhouette} fill={base} />
          {Object.entries(areas).map(([id, path]) => (
            <Path key={id} d={path} fill={fill(id)} stroke={outline} strokeWidth={0.8}
              strokeLinejoin="round" onPress={onPick ? () => onPick(id) : undefined} />
          ))}
        </G>
      ))}
    </Svg>
  );
}

export default function MuscleMap({ groups, onPick, exercise }) {
  const { colors, isDark } = useAppTheme();
  const palette = { primary: colors.primary, secondary: '#F39942' };
  const note = muscleNote(exercise);
  const linked = !exercise?.muscleOverride && atlasEntry(exercise);
  const activeId = id => {
    if (linked && ['gluteusMedius', 'supraspinatus', 'infraspinatus', 'teresMinor', 'transversus', 'tensorFasciae'].includes(id)) return id;
    if (groups.primary.includes(id) || groups.secondary.includes(id)) return id;
    return groups.primary.includes(REGION[id]) || groups.secondary.includes(REGION[id]) ? REGION[id] : id;
  };
  const fill = id => groups.primary.includes(activeId(id)) ? palette.primary
    : groups.secondary.includes(activeId(id)) ? palette.secondary : isDark ? '#576575' : '#B8C2CB';
  const figure = { fill, onPick: onPick && (id => onPick(activeId(id))), outline: colors.surface, base: isDark ? '#36414E' : '#DDE3EA' };
  return (
    <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.figures}>
        <Figure areas={front} {...figure} />
        <Figure areas={back} {...figure} />
      </View>
      {['primary', 'secondary'].map(role => groups[role].length > 0 && (
        <View key={role} style={styles.legend}>
          <View style={[styles.dot, { backgroundColor: palette[role] }]} />
          <Text style={[typography.meta, styles.copy, { color: colors.text }]}>
            <Text style={typography.button}>{role === 'primary' ? 'Principales' : 'Secundarios'} · </Text>
            {(linked ? atlasLabels(linked, role) : groups[role].map(id => MUSCLES[id])).join(', ')}
          </Text>
        </View>
      ))}
      {note && <Text style={[typography.meta, { color: colors.muted }]}>{note}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderWidth: 1, borderRadius: 18, padding: 12, gap: 8 },
  figures: { flexDirection: 'row', justifyContent: 'space-evenly' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  copy: { flex: 1 },
});