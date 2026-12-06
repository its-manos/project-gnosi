// AST-27 figure 1: Algol light curve, sized for a phone (text stays >= 30 px at 1200 px width).
// Usage: node fig27a.cjs [data.csv]  (CSV columns: JD,mag[,...]; without a file, a simulated series is drawn).
const fs=require('fs');const {C,T,svg,out}=require('./common.cjs');
const P=2.867343, hw=4.815/24;
function algol(t,t0){let ph=((t-t0)/P)%1;if(ph<0)ph+=1;const dt=Math.min(ph,1-ph)*P;let f=1;if(dt<hw)f-=0.67*(1-Math.pow(dt/hw,1.5));const d2=Math.abs(ph-0.5)*P;if(d2<hw)f-=0.05*(1-Math.pow(d2/hw,1.5));return f;}
let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
const gauss=()=>{let u=0;for(let i=0;i<6;i++)u+=rnd();return (u-3)/Math.sqrt(0.5);};
const W=1200,H=920,L=150,R=1150,Tp=150,B=760;
let pts,t1,m1,m2,real=false,label;
if(process.argv[2]){real=true;const rows=fs.readFileSync(process.argv[2],'utf8').trim().split(/\r?\n/).filter(l=>/^\d/.test(l)).map(l=>l.split(',').map(Number));
 const jd0=Math.floor(rows[0][0]-0.5)+0.5;const mags=rows.map(r=>r[1]).sort((a,b)=>a-b);const ref=mags[Math.floor(mags.length*0.25)];
 pts=rows.map(r=>[r[0]-jd0,Math.pow(10,-0.4*(r[1]-ref))]);t1=Math.ceil(Math.max(...pts.map(p=>p[0]))*2)/2;
 const mins=pts.filter(p=>p[1]<0.45).map(p=>p[0]);m1=mins.length?mins[0]:null;m2=null;label=process.argv[3]||'';}
else{t1=3.5;const t0=0.2;m1=t0;m2=t0+P;pts=[];
 for(let t=0;t<=t1;t+=1/72){const fr=t%1;if(fr>0.45)continue;pts.push([t,algol(t,t0)+0.02*gauss()]);}}
const X=t=>L+(R-L)*t/t1, Y=f=>B-(B-Tp)*(f-0.2)/(1.12-0.2);
let b='';
b+=T(40,70,real?'Καμπύλη φωτός του Αλγκόλ':'Καμπύλη φωτός του Αλγκόλ (προσομοίωση)',{size:40,weight:'bold',fill:C.cream});
for(const f of [0.4,0.6,0.8,1.0]){b+=`<line x1="${L}" y1="${Y(f)}" x2="${R}" y2="${Y(f)}" stroke="${C.grid}" stroke-width="1.5" opacity="0.45"/>`;b+=T(L-16,Y(f)+11,f.toFixed(1).replace('.',','),{size:30,anchor:'end',fill:C.axis});}
for(let d=0;d<=t1;d+=1){b+=T(X(d),B+46,String(d),{size:30,anchor:'middle',fill:C.axis});b+=`<line x1="${X(d)}" y1="${B}" x2="${X(d)}" y2="${B+10}" stroke="${C.axis}" stroke-width="2"/>`;}
b+=`<line x1="${L}" y1="${B}" x2="${R}" y2="${B}" stroke="${C.axis}" stroke-width="2.5"/><line x1="${L}" y1="${Tp}" x2="${L}" y2="${B}" stroke="${C.axis}" stroke-width="2.5"/>`;
pts.forEach(([t,f])=>{if(t<=t1)b+=`<circle cx="${X(t)}" cy="${Y(f)}" r="5.5" fill="${C.blue}"/>`;});
if(m1!=null&&m2!=null){const ya=Y(0.26);
 b+=`<line x1="${X(m1)}" y1="${ya}" x2="${X(m2)}" y2="${ya}" stroke="${C.cream}" stroke-width="4" marker-start="url(#ah-cream)" marker-end="url(#ah-cream)"/>`;
 b+=T((X(m1)+X(m2))/2,ya-18,'Περίοδος',{size:32,anchor:'middle',fill:C.cream,weight:'bold'});}
if(m1!=null){const xd=X(Math.min(m1+1.5,t1-0.3));b+=`<line x1="${X(m1)+12}" y1="${Y(0.34)}" x2="${xd}" y2="${Y(0.34)}" stroke="${C.salmon}" stroke-width="2" stroke-dasharray="6 6"/>`;b+=`<line x1="${xd}" y1="${Y(1)}" x2="${xd}" y2="${Y(0.34)}" stroke="${C.salmon}" stroke-width="4" marker-start="url(#ah-salmon)" marker-end="url(#ah-salmon)"/>`;b+=T(xd+14,Y(0.6),'Βάθος',{size:32,fill:C.salmon,weight:'bold'});}
// scatter: second night (no eclipse)
const n0=pts.filter(p=>p[0]>=1&&p[0]<1.45&&p[1]>0.9);if(n0.length){const a=X(n0[0][0]),z=X(n0[n0.length-1][0]);b+=`<path d="M${a},${Y(1.075)} L${a},${Y(1.095)} L${z},${Y(1.095)} L${z},${Y(1.075)}" fill="none" stroke="${C.teal}" stroke-width="3"/>`;b+=T((a+z)/2,Y(1.095)-14,'Διασπορά',{size:30,anchor:'middle',fill:C.teal,weight:'bold'});}
// gap: first daytime interval
const ga=X(0.45),gz=X(1);b+=`<rect x="${ga}" y="${Y(1.1)}" width="${gz-ga}" height="${Y(0.88)-Y(1.1)}" rx="6" fill="none" stroke="${C.gold}" stroke-width="3" stroke-dasharray="9 7"/>`;b+=T((ga+gz)/2,Y(0.8),'Κενό',{size:30,anchor:'middle',fill:C.gold,weight:'bold'});b+=T((ga+gz)/2,Y(0.8)+36,'(ημέρα)',{size:26,anchor:'middle',fill:C.gold});
b+=T((L+R)/2,B+104,'Ημέρες',{size:32,anchor:'middle',fill:C.text});
b+=T(52,(Tp+B)/2,'Ροή (1 = κανονική)',{size:30,anchor:'middle',fill:C.text,extra:`transform="rotate(-90 52 ${(Tp+B)/2})"`});
if(label)b+=T(40,H-30,label,{size:24,fill:C.axis});
out('ast27-light-curve',svg(W,H,b));
