import type { AvatarVariant } from "../state/PlayerAvatar";
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { TROPHY_RANKS, nextTrophy, type Trophy, type TrophyFamily } from '../gamification/trophies';
import PlayerCharacter from './PlayerCharacter';
import ProgressTrack from './ProgressTrack';
import { ProgressBarFill } from './ProgressMotion';
import { MotionPop } from './ProgressScreenMotion';
import Svg, { Path } from 'react-native-svg';
import { TrophyMedal } from './ProfileMarks';
import { colors } from '../theme';

const FAMILIES: readonly TrophyFamily[] = ['lessons', 'worlds', 'daily', 'streak', 'revision', 'hangman'];
const units: Record<TrophyFamily, string> = { lessons: 'μαθήματα', worlds: 'κόσμοι', daily: 'ημέρες με κουίζ', streak: 'ημέρες σερί', revision: 'ημέρες επανάληψης', hangman: 'νίκες με XP' };
/** A trophy's size in words: "1 μάθημα", "15 μαθήματα". */
function goal(trophy: Trophy) {
  if (trophy.target !== 1) return `${trophy.target} ${units[trophy.family]}`;
  return '1 ' + ({ lessons: 'μάθημα', worlds: 'κόσμος', daily: 'ημέρα με κουίζ', streak: 'ημέρα σερί', revision: 'ημέρα επανάληψης', hangman: 'νίκη με XP' } as const)[trophy.family];
}

/** One tier of a family. The family's next tier shows how far it has come;
 * later tiers show their size in words; earned tiers say so in brass. */
function TrophyTile({ trophy, next, delay }: { trophy: Trophy; next: boolean; delay: number }) {
  return <View style={[styles.tile, !trophy.unlocked && !next && styles.locked]} accessible
    accessibilityLabel={`${trophy.title}, βαθμίδα ${trophy.tier}. ${trophy.description}: ${Math.min(trophy.current, trophy.target)} από ${trophy.target}. ${trophy.unlocked ? 'Κερδήθηκε' : 'Κλειδωμένο'}`}>
    <MotionPop delay={delay}>
      <TrophyMedal family={trophy.family} tier={trophy.unlocked ? trophy.tier : 0} size={40} />
    </MotionPop>
    <Text style={styles.tileTitle}>{TROPHY_RANKS[trophy.tier - 1]}</Text>
    <Text style={[styles.tileCaption, trophy.unlocked && styles.tileEarned, next && trophy.current > 0 && styles.tileNext]}>
      {trophy.unlocked ? 'Κερδήθηκε'
        : next && trophy.current > 0 ? `${Math.min(trophy.current, trophy.target)} από ${trophy.target}` : goal(trophy)}</Text>
  </View>;
}

/** A round close button in the frame of the Profile pages' back button. */
function CloseButton({ onPress }: { onPress: () => void }) {
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel="Κλείσιμο συλλογής" hitSlop={6}
    style={({ pressed }) => [styles.close, pressed && styles.closePressed]}>
    <Svg width={14} height={14} viewBox="0 0 16 16" accessible={false} pointerEvents="none">
      <Path d="M3.5 3.5l9 9m0-9-9 9" stroke="#C9BEFF" strokeWidth={2} strokeLinecap="round" fill="none" />
    </Svg>
  </Pressable>;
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
          <View style={styles.sheetHeader}>
            <View style={styles.sheetCopy}>
              <Text accessibilityRole="header" style={styles.sheetTitle}>{mode === 'character' ? 'Ο χαρακτήρας σου' : 'Οι διακρίσεις σου'}</Text>
              <Text testID="collection-caption" style={styles.muted}>{mode === 'character'
                ? 'Διάλεξε εμφάνιση. Μένει ίδια καθώς ανεβαίνεις επίπεδα.'
                : earned.length ? `Έχεις κερδίσει ${earned.length} από ${trophies.length}` : 'Η πρώτη σου διάκριση σε περιμένει.'}</Text>
            </View>
            <CloseButton onPress={() => setOpen(false)} />
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.collection}>
            {mode === 'character' ? <>
              <View style={styles.choices}>
                {(['male', 'female'] as const).map(value => {
                  const selected = variant === value;
                  return <Pressable key={value}
                    accessibilityRole="radio" accessibilityLabel={value === 'male' ? 'Εμφάνιση 1' : 'Εμφάνιση 2'}
                    accessibilityState={{ checked: selected, disabled: saving }} disabled={saving}
                    onPress={async () => { if (await onChooseVariant?.(value)) setOpen(false); }}
                    style={[styles.choice, selected && styles.choiceSelected]}>
                    <PlayerCharacter level={level} size={104} variant={value} />
                    <View style={[styles.choiceMark, selected && styles.choiceMarkSelected]}>
                      {selected ? <Svg width={12} height={12} viewBox="0 0 16 16" accessible={false} pointerEvents="none">
                        <Path d="M3.5 8.4 6.6 11.3 12.5 4.9" stroke="#161427" strokeWidth={2.4}
                          strokeLinecap="round" strokeLinejoin="round" fill="none" />
                      </Svg> : null}
                    </View>
                  </Pressable>;
                })}
              </View>
              {saving ? <Text style={styles.muted}>Αποθήκευση…</Text> : null}
              {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
            </> : <>
              <Text style={styles.muted}>Κάθε βαθμίδα είναι μία ξεχωριστή διάκριση και μένει στη συλλογή σου.</Text>
              {FAMILIES.map((family, f) => {
                const items = trophies.filter(t => t.family === family);
                const won = items.filter(t => t.unlocked).length;
                const nextTier = items.find(t => !t.unlocked);
                return <View key={family} testID={'collection-family-' + family} style={styles.familySection}>
                  <View style={styles.heading}>
                    <Text style={styles.title}>{items[0]?.title}</Text>
                    <View accessible={false} pointerEvents="none" style={styles.rule} />
                    {won ? <Text style={styles.familyCount}>{won} από {items.length}</Text> : null}
                  </View>
                  <Text style={styles.muted}>{items[0]?.description}</Text>
                  <View style={styles.grid}>{items.map((t, k) => <TrophyTile key={t.id} trophy={t}
                    next={t === nextTier} delay={120 + f * 60 + k * 45} />)}</View>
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
  close: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: '#6A618C', backgroundColor: '#1C2136' },
  closePressed: { backgroundColor: '#2D304A' },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sheetCopy: { flex: 1, minWidth: 0, gap: 2 },
  sheetTitle: { color: colors.text, fontSize: 21, lineHeight: 27, fontWeight: '900' },
  familyCount: { color: colors.accentLight, fontSize: 12, lineHeight: 17, fontWeight: '800', fontVariant: ['tabular-nums'] },
  tileEarned: { color: colors.brass, fontWeight: '700' },
  tileNext: { color: colors.accentLight, fontWeight: '800' },
  choiceMark: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: '#3B3956', alignItems: 'center', justifyContent: 'center' },
  choiceMarkSelected: { backgroundColor: colors.accent, borderColor: colors.accent },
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: '3.5%', rowGap: 4 },
  tile: { width: '31%', alignItems: 'center', justifyContent: 'flex-start', gap: 3, paddingVertical: 8 },
  tileTitle: { color: colors.text, fontSize: 12, lineHeight: 16, fontWeight: '800' },
  tileCaption: { color: colors.textMuted, fontSize: 11, lineHeight: 15, textAlign: 'center' },
  locked: { opacity: 0.6 },
  characterButton: { alignItems: 'center', justifyContent: 'center', minWidth: 76, gap: 2 },
  scrim: { flex: 1, backgroundColor: '#070E1AE8', justifyContent: 'center', alignItems: 'center', padding: 16 },
  panel: { width: '100%', maxWidth: 600, maxHeight: '90%', backgroundColor: '#141B2C', padding: 18, borderRadius: 22, gap: 14,
    borderWidth: 1, borderColor: '#2F3550' },
  collection: { gap: 20, paddingBottom: 12 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  choice: { flex: 1, minWidth: 112, alignItems: 'center', gap: 10, paddingVertical: 14, borderRadius: 16, borderWidth: 1, borderColor: '#343A55', backgroundColor: '#1A2033' },
  choiceSelected: { borderColor: '#7A6FCC', backgroundColor: '#1F1D33' },
  error: { color: '#F0B8B8', fontSize: 12, lineHeight: 18 },
});
