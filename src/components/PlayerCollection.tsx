import type { AvatarVariant } from "../state/PlayerAvatar";
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { TROPHY_RANKS, nextTrophy, type Trophy, type TrophyFamily } from '../gamification/trophies';
import PlayerCharacter from './PlayerCharacter';
import ProgressTrack from './ProgressTrack';
import { ProgressBarFill } from './ProgressMotion';
import { MotionPop } from './ProgressScreenMotion';
import { TrophyMedal } from './ProfileMarks';
import { colors } from '../theme';

const FAMILIES: readonly TrophyFamily[] = ['lessons', 'worlds', 'daily', 'streak', 'revision', 'hangman'];
const units: Record<TrophyFamily, string> = { lessons: 'μαθήματα', worlds: 'κόσμοι', daily: 'ημέρες με κουίζ', streak: 'ημέρες σερί', revision: 'ημέρες επανάληψης', hangman: 'νίκες με XP' };
/** A trophy's size in words: "1 μάθημα", "15 μαθήματα". */
function goal(trophy: Trophy) {
  if (trophy.target !== 1) return `${trophy.target} ${units[trophy.family]}`;
  return '1 ' + ({ lessons: 'μάθημα', worlds: 'κόσμος', daily: 'ημέρα με κουίζ', streak: 'ημέρα σερί', revision: 'ημέρα επανάληψης', hangman: 'νίκη με XP' } as const)[trophy.family];
}

function TrophyTile({ trophy }: { trophy: Trophy }) {
  return <View style={[styles.tile, !trophy.unlocked && styles.locked]} accessible
    accessibilityLabel={`${trophy.title}, βαθμίδα ${trophy.tier}. ${trophy.description}: ${Math.min(trophy.current, trophy.target)} από ${trophy.target}. ${trophy.unlocked ? 'Κερδήθηκε' : 'Κλειδωμένο'}`}>
    <TrophyMedal family={trophy.family} tier={trophy.unlocked ? trophy.tier : 0} size={40} />
    <Text style={styles.tileTitle}>{TROPHY_RANKS[trophy.tier - 1]}</Text>
    <Text style={styles.tileCaption}>{trophy.unlocked ? 'Κερδήθηκε'
      : trophy.current > 0 ? `${Math.min(trophy.current, trophy.target)} από ${trophy.target}` : goal(trophy)}</Text>
  </View>;
}

export default function PlayerCollection({ trophies, ready, level, mode = 'trophies', dense = false, characterSize, variant = 'male', onChooseVariant, saving = false, error }: {
  trophies: readonly Trophy[]; ready: boolean; level: number; mode?: 'trophies' | 'character'; dense?: boolean; characterSize?: number;
  variant?: AvatarVariant; onChooseVariant?: (value: AvatarVariant) => Promise<boolean>; saving?: boolean; error?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const earned = trophies.filter(t => t.unlocked);
  const next = nextTrophy(trophies);
  const medal = dense ? 40 : 46;
  const portrait = characterSize ?? (dense ? 88 : 100);
  return <>
    {mode === 'character' ? <Pressable onPress={() => setOpen(true)} disabled={!ready}
      accessibilityRole="button" accessibilityLabel="Επίλεξε εμφάνιση χαρακτήρα"
      style={styles.characterButton}>
      <View style={{ width: portrait, height: portrait }}>
        {ready ? <PlayerCharacter level={level} size={portrait} variant={variant} /> : null}
      </View>
      <Text style={styles.change}>Αλλαγή ›</Text>
    </Pressable> : <View testID="profile-achievements" style={styles.section}>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={styles.title}>Διακρίσεις</Text>
        <View accessible={false} pointerEvents="none" style={styles.rule} />
        <Pressable onPress={() => setOpen(true)} disabled={!ready} accessibilityRole="button"
          accessibilityLabel="Όλες οι διακρίσεις"
          accessibilityHint={ready ? `Έχεις κερδίσει ${earned.length} από ${trophies.length}` : undefined}
          hitSlop={{ top: 8, bottom: 8 }} style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
          <Text style={styles.linkText}>Όλες ›</Text>
        </Pressable>
      </View>
      {/* One medal per family, in the tone of its highest earned tier. */}
      <View style={styles.medals}>
        {FAMILIES.map((family, i) => {
          const items = trophies.filter(t => t.family === family);
          const best = ready ? items.filter(t => t.unlocked).at(-1) : undefined;
          return <Pressable key={family} testID={'profile-medal-' + family} onPress={() => setOpen(true)} disabled={!ready}
            accessibilityRole="button"
            accessibilityLabel={(items[0]?.title ?? '') + '. ' + (best ? 'Βαθμίδα ' + best.tier + ' από ' + items.length : 'Καμία βαθμίδα ακόμη')}
            style={({ pressed }) => [styles.medal, pressed && styles.pressed]}>
            <MotionPop delay={ready ? 320 + i * 80 : 0}>
              <TrophyMedal family={family} tier={best?.tier ?? 0} size={medal} />
            </MotionPop>
            <Text style={styles.rank}>{best ? TROPHY_RANKS[best.tier - 1] : ' '}</Text>
          </Pressable>;
        })}
      </View>
      {!ready ? <Text style={styles.muted}>Φόρτωση διακρίσεων…</Text>
        : next ? <Pressable testID="profile-next-trophy" onPress={() => setOpen(true)} accessibilityRole="button"
          accessibilityLabel={`Επόμενη διάκριση: ${next.title} ${TROPHY_RANKS[next.tier - 1]}. ${next.description}: ${next.current} από ${next.target}. Άνοιγμα συλλογής.`}
          style={({ pressed }) => [styles.next, pressed && styles.pressed]}>
          <View style={styles.nextRow}>
            <Text style={styles.nextTitle} numberOfLines={1}>Επόμενη: <Text style={styles.nextName}>{next.title} {TROPHY_RANKS[next.tier - 1]}</Text></Text>
            {/* An untouched goal shows its size in words, never "0 από N". */}
            <Text testID="profile-next-trophy-count" style={[styles.goalCount, next.current === 0 && styles.goalCountQuiet]}>
              {next.current > 0 ? `${next.current} από ${next.target}` : goal(next)}
            </Text>
          </View>
          <ProgressTrack variant="destination" accessible={false}>
            <ProgressBarFill tone="knowledge" percent={Math.min(100, next.current / next.target * 100)} />
          </ProgressTrack>
        </Pressable> : <Text style={styles.muted}>Κέρδισες όλες τις διακρίσεις!</Text>}
    </View>}
    {open ? <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <View style={styles.scrim}>
        <View style={styles.panel} accessibilityViewIsModal>
          <View style={styles.heading}>
            <Text style={styles.title}>{mode === 'character' ? 'Ο χαρακτήρας σου' : 'Οι διακρίσεις σου'}</Text>
            <Pressable onPress={() => setOpen(false)} accessibilityRole="button" accessibilityLabel="Κλείσιμο συλλογής" style={styles.close}>
              <Text style={styles.linkText}>Κλείσιμο ✕</Text>
            </Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.collection}>
            {mode === 'character' ? <>
              <Text style={styles.muted}>Διάλεξε εμφάνιση για την κλάση σου. Η επιλογή σου παραμένει καθώς ανεβαίνεις επίπεδα.</Text>
              <View style={styles.choices}>
                {(['male', 'female'] as const).map(value => <Pressable key={value}
                  accessibilityRole="radio" accessibilityLabel={value === 'male' ? 'Εμφάνιση 1' : 'Εμφάνιση 2'}
                  accessibilityState={{ checked: variant === value, disabled: saving }} disabled={saving}
                  onPress={async () => { if (await onChooseVariant?.(value)) setOpen(false); }}
                  style={[styles.choice, variant === value && styles.choiceSelected]}>
                  <PlayerCharacter level={level} size={104} variant={value} />
                  <Text style={styles.linkText}>{variant === value ? 'Επιλεγμένο ✓' : 'Επιλογή'}</Text>
                </Pressable>)}
              </View>
              {saving ? <Text style={styles.muted}>Αποθήκευση…</Text> : null}
              {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
            </> : <>
              <Text style={styles.muted}>Κάθε βαθμίδα είναι μία ξεχωριστή διάκριση. Οι κερδισμένες διακρίσεις παραμένουν στη συλλογή σου.</Text>
              {FAMILIES.map(family => {
                const items = trophies.filter(t => t.family === family);
                return <View key={family} style={styles.familySection}>
                  <Text style={styles.familyTitle}>{items[0]?.title}</Text>
                  <Text style={styles.muted}>{items[0]?.description}</Text>
                  <View style={styles.grid}>{items.map(t => <TrophyTile key={t.id} trophy={t} />)}</View>
                </View>;
              })}
            </>}
          </ScrollView>
        </View>
      </View>
    </Modal> : null}
  </>;
}
const styles = StyleSheet.create({
  section: { gap: 10 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { color: colors.text, fontSize: 16, lineHeight: 22, fontWeight: '800' },
  rule: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(177,165,255,0.32)' },
  muted: { color: colors.textMuted, fontSize: 12, lineHeight: 17 },
  change: { color: colors.accentLight, fontSize: 12, lineHeight: 17, fontWeight: '700' },
  link: { minHeight: 30, justifyContent: 'center', paddingHorizontal: 2 },
  close: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  linkText: { color: colors.accentLight, fontSize: 13, fontWeight: '800' },
  pressed: { opacity: 0.7 },
  medals: { flexDirection: 'row', justifyContent: 'space-between' },
  medal: { alignItems: 'center', gap: 2, minWidth: 44 },
  rank: { color: colors.textBody, fontSize: 12, lineHeight: 16, fontWeight: '800' },
  next: { gap: 7 },
  nextRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 },
  nextTitle: { flex: 1, minWidth: 0, color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  nextName: { color: colors.text, fontWeight: '800' },
  goalCount: { color: colors.accentLight, fontSize: 13, lineHeight: 19, fontWeight: '800', fontVariant: ['tabular-nums'] },
  goalCountQuiet: { color: colors.textMuted, fontWeight: '400' },
  familySection: { gap: 6 },
  familyTitle: { color: colors.text, fontSize: 15, lineHeight: 21, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: '3.5%', rowGap: 4 },
  tile: { width: '31%', alignItems: 'center', justifyContent: 'flex-start', gap: 3, paddingVertical: 8 },
  tileTitle: { color: colors.text, fontSize: 12, lineHeight: 16, fontWeight: '800' },
  tileCaption: { color: colors.textMuted, fontSize: 11, lineHeight: 15, textAlign: 'center' },
  locked: { opacity: 0.72 },
  characterButton: { alignItems: 'center', justifyContent: 'center', minWidth: 76, gap: 2 },
  scrim: { flex: 1, backgroundColor: '#070E1AE8', justifyContent: 'center', alignItems: 'center', padding: 20 },
  panel: { width: '100%', maxWidth: 600, maxHeight: '88%', backgroundColor: '#152133', padding: 16, borderRadius: 22, gap: 10 },
  collection: { gap: 16, paddingBottom: 12 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  choice: { flex: 1, minWidth: 112, alignItems: 'center', gap: 8, paddingVertical: 14, borderRadius: 16, borderWidth: 1, borderColor: '#3C4055', backgroundColor: '#202A3C' },
  choiceSelected: { borderColor: '#B5A4EE', backgroundColor: '#2B304A' },
  error: { color: '#F0B8B8', fontSize: 12, lineHeight: 18 },
});
