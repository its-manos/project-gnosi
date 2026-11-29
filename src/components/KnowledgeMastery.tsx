import { asBuiltinQuestion, describeMistakeAnswer } from "../knowledge/mistakes";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useMistakesModel } from "../hooks/useMistakesModel";
import ActionButton from "./ActionButton";
import { colors } from "../theme";

function countLabel(count: number, one: string, many: string) {
  return count + " " + (count === 1 ? one : many);
}

/**
 * The mistakes themselves. Progress already shows how many wait, so this
 * view leads with the list and keeps the counts to the two filter labels.
 */
export default function KnowledgeMastery({ onOpen }: { onOpen: () => void }) {
  const { model, ready } = useMistakesModel();
  const [showRevised, setShowRevised] = useState(false);
  const [limit, setLimit] = useState(20);
  if (!ready) return <Text style={styles.body}>Φόρτωση…</Text>;
  if (!model.total) return <View style={styles.card} testID="knowledge-mastery">
    <Text style={styles.body}>Δεν έχεις λάθη ακόμη. Όσες ερωτήσεις απαντήσεις λάθος θα έρχονται εδώ για επανάληψη.</Text>
  </View>;
  const revisedRows = model.rows.filter(row => row.revised && row.available);
  const revisedView = showRevised || !model.pending.length;
  const listed = revisedView ? revisedRows : model.pending;

  return <View style={styles.card} testID="knowledge-mastery">
    {model.pending.length ? <ActionButton label="Ξεκίνα την επανάληψη" onPress={onOpen} /> : null}
    {/* Both filters only when both lists have rows: never a "0" tab. */}
    {!(model.pending.length && model.revised) ? <Text accessibilityRole="header" style={styles.listHeading}>
      {revisedView ? countLabel(model.revised, "διορθωμένο λάθος", "διορθωμένα λάθη") : model.pending.length + " για επανάληψη"}
    </Text> : <View style={styles.filters} accessibilityRole="tablist">
      {([false, true] as const).map(revised => {
        const selected = revisedView === revised;
        const count = revised ? model.revised : model.pending.length;
        return <Pressable key={String(revised)} testID={revised ? "mistakes-revised" : "mistakes-pending"}
          style={({ pressed }) => [styles.filter, selected && styles.filterSelected, pressed && styles.pressed]}
          accessibilityRole="tab" accessibilityState={{ selected }}
          onPress={() => { setShowRevised(revised); setLimit(20); }}>
          <Text style={[styles.filterText, selected && styles.filterTextSelected]}>
            {revised ? countLabel(count, "διορθωμένο", "διορθωμένα") : count + " για επανάληψη"}
          </Text>
        </Pressable>;
      })}
    </View>}
    {listed.length ? listed.slice(0, limit).map(row => <View key={`${row.questionId}:${row.version}`} style={styles.row}>
      <Text style={styles.source}>{row.item!.title}</Text>
      <Text style={styles.title}>{row.item!.question.prompt}</Text>
      <Text style={styles.body}>Η επιλογή σου: {describeMistakeAnswer(asBuiltinQuestion(row.item!.question), row.wrong!.value)}</Text>
    </View>) : <Text style={styles.body}>
      {revisedView ? "Τα λάθη που διορθώνεις θα εμφανίζονται εδώ." : "Κανένα λάθος σε αναμονή."}
    </Text>}
    {listed.length > limit ? <Pressable style={styles.more} accessibilityRole="button" onPress={() => setLimit(n => n + 20)}>
      <Text style={styles.link}>Περισσότερα ({listed.length - limit})</Text>
    </Pressable> : null}
    <Text style={styles.note}>Μία σωστή απάντηση, σε επανάληψη ή σε οποιοδήποτε κουίζ, διορθώνει ένα λάθος. Αν το ξαναχάσεις, επιστρέφει εδώ.</Text>
    {model.unavailable ? <Text style={styles.note}>{model.unavailable} από παλιότερες εκδόσεις διατηρούνται στο ιστορικό και δεν μπαίνουν στην επανάληψη.</Text> : null}
  </View>;
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  filters: { flexDirection: "row", gap: 8, marginTop: 2 },
  listHeading: { color: colors.text, fontSize: 16, lineHeight: 22, fontWeight: "800", marginTop: 2 },
  filter: { minHeight: 40, paddingHorizontal: 14, borderRadius: 20, justifyContent: "center",
    borderWidth: 1, borderColor: "#34364D" },
  filterSelected: { backgroundColor: "#322D4E", borderColor: "#595375" },
  pressed: { opacity: 0.8 },
  filterText: { color: colors.textMuted, fontSize: 13, fontWeight: "700" },
  filterTextSelected: { color: "#C1B5FF", fontWeight: "900" },
  row: { paddingVertical: 12, gap: 5, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#364456" },
  source: { color: colors.accentLight, fontSize: 11, lineHeight: 16, fontWeight: "800" },
  title: { color: colors.text, fontSize: 14, fontWeight: "700", lineHeight: 21 },
  body: { color: colors.textBody, fontSize: 13, lineHeight: 20 },
  note: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  more: { minHeight: 44, justifyContent: "center" },
  link: { color: colors.accentLight, fontSize: 14, fontWeight: "800" },
});
