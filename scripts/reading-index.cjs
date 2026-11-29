const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const { load } = require("./helpers/load-typescript.cjs");

const {
  getReadingCategoryLessons, getReadingCategorySubcategories, getReadingPath, readingCategories,
} = load("src/data/readingCatalogue.ts");

const root = path.resolve(__dirname, "..");
const cataloguePath = "src/data/lessons.ts";
const parse = file => ts.createSourceFile(file, fs.readFileSync(path.join(root, file), "utf8"), ts.ScriptTarget.Latest, true);
const usage = "npm run --silent content:index -- [category [subcategory [lesson-id]]]";
const [categoryId, subcategoryId, lessonId, extra] = process.argv.slice(2);

function sourceLocations(ids) {
  const locations = new Map();
  const catalogue = parse(cataloguePath);
  for (const declaration of catalogue.statements) {
    if (!ts.isImportDeclaration(declaration) || declaration.importClause?.isTypeOnly) continue;
    const file = path.posix.join(path.posix.dirname(cataloguePath), declaration.moduleSpecifier.text + ".ts");
    const source = parse(file);
    function visit(node) {
      if (ts.isObjectLiteralExpression(node)) {
        const fields = new Map(node.properties.filter(ts.isPropertyAssignment).map(property => [property.name.text, property.initializer]));
        const id = fields.get("id")?.text;
        if (ids.has(id) && fields.has("subcategoryId") && fields.has("sections")) {
          const start = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
          const end = source.getLineAndCharacterOfPosition(node.end).line + 1;
          locations.set(id, `${file}:${start}-${end}`);
          return;
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
  }
  return locations;
}

function printIndex() {
  if (categoryId === "--help") {
    console.log(usage);
    return;
  }
  if (!categoryId) {
    for (const category of readingCategories) {
      console.log(`${category.id}\t${category.title}\t${getReadingCategoryLessons(category.id).length}`);
    }
    return;
  }
  const category = readingCategories.find(item => item.id === categoryId);
  if (!category || extra) throw new Error(usage);
  const regions = getReadingCategorySubcategories(category.id);
  if (!subcategoryId) {
    for (const region of regions) console.log(`${region.id}\t${region.title}\t${getReadingPath(region.id).length}`);
    if (!regions.length) console.log(`${category.id}\t${category.title}\t0`);
    return;
  }
  if (!regions.some(region => region.id === subcategoryId)) throw new Error(`Unknown active subcategory: ${categoryId}/${subcategoryId}`);
  const lessons = getReadingPath(subcategoryId).filter(lesson => !lessonId || lesson.id === lessonId);
  if (!lessons.length) throw new Error(`Unknown active lesson: ${lessonId}`);
  const locations = sourceLocations(new Set(lessons.map(lesson => lesson.id)));
  for (const lesson of lessons) {
    const location = locations.get(lesson.id);
    if (!location) throw new Error(`Source location missing for ${lesson.id}`);
    console.log(`${lesson.id}\t${lesson.title}\t${location}`);
  }
}

try {
  printIndex();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
