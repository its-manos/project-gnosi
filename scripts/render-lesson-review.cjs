#!/usr/bin/env node
const { readFile, writeFile } = require('node:fs/promises');
const { dirname, resolve } = require('node:path');
const sharp = require('sharp');
const { load } = require('./helpers/load-typescript.cjs');

const { getParagraphId, getParagraphText, getReadingQuestionPlacements } = load('src/utils/lessonProgress.ts');
const { remoteImageCandidates } = load('src/utils/commonsImage.ts');
const escape = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const inline = value => escape(value).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
const https = value => typeof value === 'string' && value.startsWith('https://');
const link = (label, url) => https(url) ? `<a href="${escape(url)}">${escape(label)}</a>` : escape(label);
const list = (items, type = 'ul') => `<${type}>${items.map(item => `<li>${inline(item)}</li>`).join('')}</${type}>`;

async function readImage(figure, directory) {
  if (figure.path) return readFile(resolve(directory, figure.path));
  if (!https(figure.url)) throw new Error('An image needs a local path or an HTTPS URL');
  const candidate = remoteImageCandidates(figure.url)[0];
  const response = await fetch(candidate.uri, { headers: candidate.headers, signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`Image download HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

async function renderFigure(figure, directory, compact) {
  if (!figure.caption?.trim() || !figure.credit?.trim()) throw new Error('Each image needs a caption and credit');
  const bytes = await readImage(figure, directory);
  const image = sharp(bytes);
  const { format } = await image.metadata();
  await image.stats();
  const mime = { png: 'png', jpeg: 'jpeg', webp: 'webp', gif: 'gif', avif: 'avif', svg: 'svg+xml' }[format];
  if (!mime) throw new Error(`Unsupported image format ${format}`);
  return `<figure${compact ? ' class="compact"' : ''}>
  <button class="image" type="button" aria-label="Μεγέθυνση εικόνας" aria-haspopup="dialog"><img src="data:image/${mime};base64,${bytes.toString('base64')}" alt="${escape(figure.caption)}"></button>
  <figcaption>${inline(figure.caption)}<small>${link(figure.credit, figure.creditUrl)}</small></figcaption>
</figure>`;
}

const questionTypes = {
  'multiple-choice': 'Πολλαπλής επιλογής', 'multiple-select': 'Πολλαπλών απαντήσεων',
  'spot-the-mistake': 'Βρες το λάθος', 'fill-in-the-blank': 'Συμπλήρωσε το κενό',
  matching: 'Αντιστοίχιση', ordering: 'Βάλε στη σειρά',
};

function renderQuestion(question, index) {
  const format = question.presentation;
  const type = format?.type ?? 'multiple-choice';
  const answers = question.answers;
  let options = list(answers, 'ol');
  let solution = inline(answers[question.correctIndex]);
  let prompt = inline(question.question);

  if (type === 'fill-in-the-blank') {
    prompt = `${inline(format.before)} <span class="blank">____</span> ${inline(format.after)}`;
  } else if (type === 'matching') {
    options = `<div class="pairs">${list(format.pairs.map(pair => pair.leftLabel))}${list([...format.pairs].reverse().map(pair => pair.rightLabel))}</div>`;
    solution = list(format.pairs.map(pair => `${pair.leftLabel} → ${pair.rightLabel}`));
  } else if (type === 'ordering') {
    options = list(format.items.map(item => item.label));
    solution = list(format.correctOrder.map(id => format.items.find(item => item.id === id).label), 'ol');
  } else if (type === 'multiple-select') {
    solution = list(format.correctIndices.map(answer => answers[answer]));
  }

  const correction = format?.correction && format.correction !== question.explanation ? `<p>${inline(format.correction)}</p>` : '';
  return `<aside class="question">
  <h4>Ερώτηση ${index + 1} <small>${questionTypes[type]}</small></h4>
  <p>${prompt}</p>${options}
  <details><summary>Απάντηση και εξήγηση</summary><div class="solution">${solution}</div>
    ${correction}<p>${inline(question.explanation)}</p>
  </details>
</aside>`;
}

async function renderLesson(lesson, directory, index) {
  if (!lesson.title?.trim() || !lesson.sections?.length) throw new Error('Each lesson needs a title and sections');
  const paragraphs = lesson.sections.flatMap(section => section.paragraphs);
  const paragraphIds = paragraphs.map((paragraph, i) => getParagraphId(paragraph, i + 1));
  const figures = new Map();
  for (const figure of lesson.figures ?? []) {
    const position = figure.afterParagraphId ? paragraphIds.indexOf(figure.afterParagraphId) + 1 : figure.afterParagraphCount;
    if (!Number.isInteger(position) || position < 1 || position > paragraphs.length) throw new Error(`Unresolved image position in ${lesson.id}`);
    try {
      const html = await renderFigure(figure, directory, position === 1);
      figures.set(position, [...(figures.get(position) ?? []), html]);
    } catch (error) {
      throw new Error(`${lesson.id}, image after paragraph ${position}: ${error.message}`);
    }
  }

  const questions = lesson.questions ?? [];
  const questionPositions = getReadingQuestionPlacements({ ...lesson, questions });
  if (questionPositions.length !== questions.length) throw new Error(`Unresolved question position in ${lesson.id}`);
  let number = 0;
  const sections = lesson.sections.map(section => `<section><h3>${escape(section.title)}</h3>${section.paragraphs.map(paragraph => {
    number++;
    return `<p>${inline(getParagraphText(paragraph))}</p>${(figures.get(number) ?? []).join('')}${questionPositions
      .filter(placement => placement.afterParagraphNumber === number)
      .map(placement => renderQuestion(questions[placement.questionIndex], placement.questionIndex)).join('')}`;
  }).join('')}</section>`);
  const sources = (lesson.sources ?? []).map(source => `<li>${link(source.title, source.url)}${source.publisher ? ` · ${escape(source.publisher)}` : ''}</li>`).join('');

  return `<article id="lesson-${index + 1}"><header><h2>${escape(lesson.title)}</h2>
  ${lesson.intro ? `<details class="intro"><summary>Εισαγωγή στην οθόνη επιλογής</summary><p>${inline(lesson.intro)}</p></details>` : ''}
  </header>${lesson.contentNote ? `<p class="note">${inline(lesson.contentNote)}</p>` : ''}
  ${sections.join('')}${sources ? `<details class="sources"><summary>Πηγές</summary><ul>${sources}</ul></details>` : ''}</article>`;
}

const styles = `
:root {
  color-scheme: light;
  --paper: #f7f5ee;
  --white: #fffdf8;
  --ink: #1a263b;
  --muted: #566274;
  --line: #d9dce1;
  --accent: #334d75;
}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { margin: 0; background: var(--paper); color: var(--ink); font: 16px/1.55 system-ui, sans-serif; }
.mast {
  background: #17243a; color: #fffdf5;
  padding: clamp(2rem, 6vw, 4rem) max(1.15rem, calc((100vw - 760px) / 2));
  border-bottom: 4px solid #c9ab70;
}
.mast nav ol { margin: 1rem 0 0; padding-left: 1.25rem; }
.mast a { color: #f5e1b6; }
.mast a:hover { text-decoration-thickness: 2px; }
h1, h2, h3 { font-family: Georgia, serif; line-height: 1.2; letter-spacing: -.025em; }
h1 { font-size: clamp(2rem, 6vw, 3.55rem); margin: 0; }
main { max-width: 760px; margin: auto; padding: 0 1.15rem 4rem; }
article { padding-top: clamp(2.1rem, 6vw, 4rem); scroll-margin-top: 1rem; }
article + article { margin-top: 3rem; border-top: 1px solid var(--line); }
h2 { font-size: clamp(1.9rem, 5vw, 2.85rem); margin: 0 0 .8rem; }
h3 { font-size: 1.53rem; margin: 2.3rem 0 .7rem; }
section > p { font: 1.13rem/1.75 Georgia, serif; margin: 0 0 1rem; }
p { overflow-wrap: break-word; }
a { color: var(--accent); text-underline-offset: 3px; }
a:focus-visible, button:focus-visible, summary:focus-visible { outline: 2px solid #5378ae; outline-offset: 4px; }
figure { margin: 1.4rem 0 1.65rem; }
.image {
  display: flex; justify-content: center; width: 100%; padding: 0;
  border: 0; border-radius: 12px; overflow: hidden; background: #17243a; cursor: zoom-in;
}
.image img { display: block; max-width: 100%; width: auto; max-height: 380px; object-fit: contain; }
figure.compact .image img { max-height: 220px; }
figcaption { padding: .65rem 0; color: var(--muted); font-size: .9rem; }
figcaption small { display: block; margin-top: .35rem; }
.intro, .sources { padding: .65rem 0; color: var(--muted); }
summary { cursor: pointer; font-weight: 650; }
.intro p { margin: .8rem 0 0; }
.note { padding: 1rem; border-left: 3px solid #c9ab70; background: var(--white); }
.question {
  background: var(--white); border: 1px solid var(--line); border-left: 3px solid #7997bb;
  border-radius: 10px; padding: 1rem 1.2rem; margin: 1.45rem 0 2rem;
}
.question h4 { margin: 0 0 .7rem; font-size: 1rem; color: var(--accent); }
.question h4 small { display: inline-block; margin-left: .45rem; color: var(--muted); font-weight: 500; }
.question p { margin: .65rem 0; }
.question ul, .question ol { padding-left: 1.4rem; }
.question li { margin: .28rem 0; }
.question details { padding-top: .6rem; border-top: 1px solid var(--line); }
.solution { margin: .6rem 0 0; font-weight: 650; }
.pairs { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 1rem; }
.blank { letter-spacing: .12em; }
.sources li { overflow-wrap: anywhere; }
dialog { max-width: min(1000px, 94vw); max-height: 94vh; padding: 1rem; border: 0; border-radius: 12px; background: #111b2c; color: #fff; }
dialog::backdrop { background: #070d18cc; }
dialog form { text-align: right; }
dialog img { display: block; max-width: 100%; max-height: 77vh; object-fit: contain; margin: .75rem auto 0; }
dialog button { font: inherit; color: var(--ink); background: #fff; border: 0; border-radius: 6px; padding: .4rem .75rem; cursor: pointer; }
@media (max-width: 480px) {
  section > p { font-size: 1.08rem; }
  .question { padding: .85rem; }
  .image img { max-height: 280px; }
  .pairs { gap: .45rem; }
}
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
`;

async function main() {
  const [destination, ...drafts] = process.argv.slice(2);
  if (!destination || drafts.length === 0) throw new Error('Usage: node scripts/render-lesson-review.cjs preview.html draft.json [...]');
  const lessons = [];
  for (const draft of drafts) {
    const value = JSON.parse(await readFile(draft, 'utf8'));
    for (const lesson of [value].flat()) lessons.push({ lesson, directory: dirname(resolve(draft)) });
  }
  if (!lessons.length) throw new Error('The review needs at least one lesson');
  const articles = await Promise.all(lessons.map(({ lesson, directory }, index) => renderLesson(lesson, directory, index)));
  const index = lessons.length > 1 ? `<nav aria-label="Μαθήματα"><ol>${lessons.map(({ lesson }, i) => `<li><a href="#lesson-${i + 1}">${escape(lesson.title)}</a></li>`).join('')}</ol></nav>` : '';
  await writeFile(destination, `<!doctype html><html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'"><title>ΓΝΩΣΗ · Προεπισκόπηση μαθημάτων</title><style>${styles}</style></head>
<body><header class="mast"><h1>Προεπισκόπηση μαθημάτων</h1>${index}</header><main>${articles.join('')}</main>
<dialog aria-label="Μεγέθυνση εικόνας"><form method="dialog"><button autofocus>Κλείσιμο</button></form><img alt=""></dialog>
<script>const dialog = document.querySelector('dialog'); const enlarged = dialog.querySelector('img');
document.querySelectorAll('.image').forEach(button => button.addEventListener('click', () => {
  const image = button.querySelector('img'); enlarged.src = image.src; enlarged.alt = image.alt; dialog.showModal();
}));</script></body></html>`, 'utf8');
  console.log(resolve(destination));
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
