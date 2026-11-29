import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { Lesson } from "../data/lessons";
import ActionButton from "../components/ActionButton";
import AnswerOption from "../components/AnswerOption";
import AppHeader from "../components/AppHeader";
import ReportContentButton from "../components/ReportContentButton";
import QuizQuestionRenderer from "../components/QuizQuestionRenderer";
import { adaptInteractiveLessonQuestion } from "../quiz/adapters";
import { evaluateAnswer } from "../quiz/engine";
import { lessonReportTarget } from "../utils/contentReports";
import { colors } from "../theme";

type Props = {
  lesson: Lesson;
  indices: number[];
  index: number;
  selected: unknown;
  onChoose: (answer: unknown) => void;
  onNext: () => void;
  onRetry: () => void;
  onBack: () => void;
};
export default function ReviewMistakesScreen({ lesson, indices, index, selected, onChoose, onNext, onRetry, onBack }: Props) {
  const questionIndex = indices[index];
  const question = lesson.questions[questionIndex];
  const interactive = adaptInteractiveLessonQuestion(lesson, questionIndex);
  const finished = indices.length > 0 && index >= indices.length;
  const correct = interactive ? evaluateAnswer(interactive, selected).correct : question && selected === question.correctIndex;
  return <ScrollView contentContainerStyle={styles.content}>
    <AppHeader onBack={onBack} backLabel="ΑΠΟΤΕΛΕΣΜΑ" />
    <Text style={styles.eyebrow}>ΕΞΑΣΚΗΣΗ ΣΤΑ ΛΑΘΗ</Text>
    <Text style={styles.title}>{finished ? "Τα διόρθωσες όλα!" : lesson.title}</Text>
    <Text style={styles.body}>Ξαναδοκίμασε τα λάθη σου. Το αρχικό σκορ διατηρείται.</Text>
    {finished ? <View style={styles.card}>
      <Text style={styles.cardTitle}>{indices.length} / {indices.length} ερωτήσεις διορθώθηκαν</Text>
      <Text style={styles.body}>Για νέο σκορ, κάνε μια πλήρη επανάληψη του μαθήματος.</Text>
      <ActionButton label="Πίσω στο αποτέλεσμα" onPress={onBack} />
    </View> : question ? <>
      <Text style={styles.counter}>{index + 1} / {indices.length} ερωτήσεις</Text>
      {interactive ? <QuizQuestionRenderer key={`${questionIndex}:${selected === null ? "draft" : "submitted"}`}
        question={interactive} answer={selected ?? undefined} onSubmit={onChoose} compactAnswered />
      : <View style={styles.card}><Text style={styles.question}>{question.question}</Text></View>}
      <ReportContentButton key={questionIndex} target={lessonReportTarget(lesson, questionIndex)} />
      {!interactive ? <View style={styles.answers}>{question.answers.map((answer, answerIndex) => <AnswerOption key={answerIndex} label={answer} index={answerIndex}
        selected={selected === answerIndex} correct={answerIndex === question.correctIndex} locked={selected !== null} onPress={() => onChoose(answerIndex)} />)}</View> : null}
      {selected !== null ? <View style={styles.card} accessibilityLiveRegion="polite">
        {!interactive ? <>
          <Text style={styles.cardTitle}>{correct ? "Το βρήκες!" : "Ας το δούμε ακόμη μία φορά"}</Text>
          <Text style={styles.body}>{question.explanation}</Text>
        </> : null}
        {!correct ? <Text style={styles.body}>Βρες τη σωστή απάντηση για να προχωρήσεις.</Text> : null}
        <ActionButton label={correct ? (index === indices.length - 1 ? "Ολοκλήρωση εξάσκησης" : "Επόμενη ερώτηση") : "Δοκίμασε ξανά"} onPress={correct ? onNext : onRetry} />
      </View> : null}
    </> : <ActionButton label="Πίσω στο αποτέλεσμα" onPress={onBack} />}
  </ScrollView>;
}
const styles = StyleSheet.create({
  content: { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: 20, paddingTop: 12, paddingBottom: 44, gap: 16 },
  eyebrow: { color: colors.accentLight, fontSize: 11, lineHeight: 18, fontWeight: "800", letterSpacing: 1 },
  title: { color: colors.text, fontSize: 27, lineHeight: 36, fontWeight: "800" },
  body: { color: colors.textBody, fontSize: 14, lineHeight: 23 },
  counter: { color: colors.textMuted, fontSize: 12, lineHeight: 20 },
  card: { padding: 20, gap: 14, borderWidth: 1, borderColor: colors.border, borderRadius: 18, backgroundColor: colors.surface },
  question: { color: colors.text, fontSize: 21, lineHeight: 30, fontWeight: "700" },
  cardTitle: { color: colors.text, fontSize: 19, lineHeight: 27, fontWeight: "700" },
  answers: { gap: 10 },
});
