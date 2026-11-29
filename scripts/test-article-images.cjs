/* global __dirname */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),ts=require('typescript');
const jsx=(type,props)=>({type,props});
function load(file,imports={}){const mod={exports:{}};const code=ts.transpileModule(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2020}}).outputText;vm.runInNewContext(code,{module:mod,exports:mod.exports,require:id=>{if(id in imports)return imports[id];throw Error(id);}});return mod.exports;}
const {load: loadData}=require('./helpers/load-typescript.cjs');
const {archive,imageMappingSource}=require('./helpers/historical-reading.cjs');
const {worldHistoryArticleMedia}=loadData(archive+'/worldHistoryMedia.ts');
const {supplementaryArticleMedia: activeFigures}=loadData('src/data/supplementaryMedia.ts');
const {supplementaryArticleMedia: archivedFigures}=loadData(archive+'/supplementaryMedia.ts');
const {inlineArticleMedia: activeMedia}=loadData('src/data/articleMedia.ts');
const {astronomyArticleMedia}=loadData('src/data/astronomyMedia.ts');
const {astronomyRemoteImageUrls}=loadData('src/data/astronomyRemoteImages.ts');
const {archivedArticleMedia}=loadData(archive+'/articleMedia.ts');
const supplementaryArticleMedia={...activeFigures,...archivedFigures};
const inlineArticleMedia={...activeMedia,...archivedArticleMedia};
const Figure=load('src/components/ArticleFigure.tsx',{'react/jsx-runtime':{jsx,jsxs:jsx},'react-native':{View:'View',Text:'Text',Pressable:'Pressable',StyleSheet:{create:x=>x},Linking:{openURL:async()=>{}}},'./ZoomableLessonImage':{__esModule:true,default:'ZoomableLessonImage'},'./ExpandableImageCaption':{__esModule:true,default:'ExpandableImageCaption'},'./ResolvedCommonsImage':{__esModule:true,default:'NativeImage'},'../theme':{colors:{},reading:{surface:'#182235',border:'#394358',accent:'#C9BEFF'}}}).default;
const nodes=t=>t&&typeof t==='object'?[t,...[t.props?.children].flat(Infinity).flatMap(nodes)]:[];
let count=0,diagrams=0;
const psychologyAssets={
 'psychology-explaining-behaviour':'evidence',
 'psychology-selective-attention':'attention',
 'psychology-memory-processes':'memory',
};
const bundleFile=imageMappingSource();
const bundleImports=Object.fromEntries([...bundleFile.matchAll(/require\("([^"]+)"\)/g)].map(m=>[m[1],m[1]]));
const {bundledLessonImages}=load(archive+'/bundledLessonImages.ts',bundleImports);
const {bundledLessonImages: activeBundledImages}=load('src/data/bundledLessonImages.ts',bundleImports);
for(const [lessonId,figures] of Object.entries(inlineArticleMedia))for(const figure of figures){count++;const url=new URL(figure.url);if((lessonId in supplementaryArticleMedia)&&url.hash.startsWith('#gnosi-supplementary-')){assert.equal(url.hash,'#gnosi-supplementary-'+lessonId);assert.equal(figure.resizeMode,'contain');assert.ok(figure.caption.includes('Πρωτότυπο'));}else if(lessonId in worldHistoryArticleMedia){assert.equal(url.hash,'#gnosi-diagram-'+lessonId);assert.equal(figure.resizeMode,'contain');assert.ok(figure.caption.includes('Πρωτότυπο'));}else if((lessonId in astronomyArticleMedia)&&url.hash.startsWith('#gnosi-diagram-')){
 assert.equal(figure.url,figure.creditUrl+url.hash);
 assert.match(url.hash,/^#gnosi-diagram-[a-z0-9-]+$/);
 assert.ok(figure.credit.startsWith('ΓΝΩΣΗ ·'));
 assert.ok(activeBundledImages[figure.url], 'each original astronomy figure has an offline asset');
}else if(lessonId in astronomyArticleMedia){
 assert.equal(astronomyRemoteImageUrls[figure.url],figure.url,'third-party astronomy figures load from the verified remote endpoint');
 assert.ok(!activeBundledImages[figure.url]);
}else if(Object.hasOwn(psychologyAssets,lessonId)){
 const stem='psychology-'+psychologyAssets[lessonId];
 assert.equal(figure.url,'https://raw.githubusercontent.com/its-manos/project-gnosi/content/psychology-foundations-pilot/assets/lesson-images/'+stem+'.png');
 assert.equal(bundledLessonImages[figure.url],'../../../assets/lesson-images/'+stem+'.png','original diagrams must resolve offline through the actual static mapping');
 assert.ok(fs.existsSync(path.join(__dirname,'../assets/lesson-images/'+stem+'.png')));
 assert.ok(fs.existsSync(path.join(__dirname,'../assets/lesson-images/'+stem+'.svg')));
 assert.equal(figure.creditUrl,'https://github.com/its-manos/project-gnosi/blob/content/psychology-foundations-pilot/assets/lesson-images/'+stem+'.svg');
 assert.ok(figure.credit.includes('CC BY 4.0'));
 assert.equal(figure.resizeMode,'contain');
}else{assert.equal(url.hostname,'commons.wikimedia.org');assert.ok(url.searchParams.has('width'),'external illustrations retain raster thumbnail requests');}const tree=Figure({figure}),image=nodes(tree).find(n=>n.type==='NativeImage');assert.ok(image);assert.equal(image.props.uri,figure.url);assert.equal(image.props.accessibilityLabel,figure.caption);assert.ok(nodes(tree).some(n=>n.type==='ExpandableImageCaption'&&n.props.caption===figure.caption),'caption remains available as expandable description');
 if(/\.svg(?:$|\?)/i.test(figure.url)) diagrams++;
 assert.equal(image.props.resizeMode,'contain','inline photos and diagrams cannot be cropped in the reader');
 assert.equal(image.props.style.aspectRatio,4/3,'responsive figure frame reserves a stable ratio');
 assert.equal(image.props.style.height,undefined,'figure should not have a fixed 218px height');
 assert.equal(image.props.style.minHeight,210);
 assert.equal(image.props.style.maxHeight,340);
 assert.equal(image.props.onDimensions,undefined,'image loads must not resize the reader and disturb resume');
 const zoom=nodes(tree).find(n=>n.type==='ZoomableLessonImage');
 assert.ok(zoom,'figure remains zoomable');assert.equal(zoom.props.image.uri,figure.url);
 if(figure.backgroundColor){
   assert.equal(zoom.props.image.backgroundColor,figure.backgroundColor,'the zoom viewer receives the diagram backing color');
   assert.ok(nodes(tree).some(n=>n.type==='View' && [n.props.style].flat().some(style=>style?.backgroundColor===figure.backgroundColor)));
 }
 assert.ok(nodes(tree).some(n=>n.props?.accessibilityLabel===`Άνοιγμα πηγής εικόνας: ${figure.credit}`),'credit/source link retained');}
assert.ok(diagrams>=3,'SVG diagrams should retain contain sizing; future additions are allowed');assert.ok(count>=20);
const compactTree = Figure({figure: astronomyArticleMedia['astronomy-introduction'][0], compact: true});
const compactImage = nodes(compactTree).find(node => node.type === 'NativeImage');
assert.equal(compactImage.props.resizeMode, 'contain', 'compact lead diagrams retain their full frame');
assert.equal(Object.assign({}, ...compactImage.props.style).maxHeight, 220);
assert.ok(nodes(compactTree).some(node => node.type === 'ZoomableLessonImage'), 'the compact figure can be enlarged');
console.log(`Article image checks passed: ${count} Commons illustrations and original bundled diagrams use the native bitmap loader; stable responsive figure framing and uncropped contents are valid; captions, attribution and failure/loading props retained. No SVG parser import or network fetch in the figure component. Native rendering mocked.`);
