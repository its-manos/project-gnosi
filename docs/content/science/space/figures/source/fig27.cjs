const {C,T,svg,out}=require('./common.cjs');
const P=2.867343, hw=4.815/24; // days
function algol(t,t0,per=P){ // t days
  let ph=((t-t0)/per)%1; if(ph<0)ph+=1; let dt=Math.min(ph,1-ph)*per; // days from primary
  let f=1; const hwp=hw*per/P;
  if(dt<hwp) f-=0.67*(1-Math.pow(dt/hwp,1.5));
  let d2=Math.abs(ph-0.5)*per; if(d2<hwp) f-=0.05*(1-Math.pow(d2/hwp,1.5));
  return f;}
let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
const gauss=()=>{let u=0;for(let i=0;i<6;i++)u+=rnd();return (u-3)/Math.sqrt(0.5);};
// Figure 1: simulated series, t=0 at 18:00 local, nights t mod 1 in [0,0.5]
{const W=1360,H=800,L=150,R=1300,Tp=125,B=620,t1=6.2;
 const X=t=>L+(R-L)*t/t1, Y=f=>B-(B-Tp)*(f-0.2)/(1.1-0.2);
 let b='';
 for(const f of [0.4,0.6,0.8,1.0]){b+=`<line x1="${L}" y1="${Y(f)}" x2="${R}" y2="${Y(f)}" stroke="${C.grid}" stroke-width="1" opacity="0.5"/>`;b+=T(L-14,Y(f)+8,f.toFixed(1).replace('.',','),{size:22,anchor:'end',fill:C.axis});}
 for(let d=0;d<=6;d++){b+=T(X(d),B+40,String(d),{size:22,anchor:'middle',fill:C.axis});b+=`<line x1="${X(d)}" y1="${B}" x2="${X(d)}" y2="${B+8}" stroke="${C.axis}" stroke-width="2"/>`;}
 // daytime shading
 for(let d=0;d<7;d++){const a=Math.max(0,d+0.5),z=Math.min(t1,d+1);if(z>a)b+=`<rect x="${X(a)}" y="${Tp}" width="${X(z)-X(a)}" height="${B-Tp}" fill="#0f1828" opacity="0.55"/>`;}
 b+=`<line x1="${L}" y1="${B}" x2="${R}" y2="${B}" stroke="${C.axis}" stroke-width="2"/><line x1="${L}" y1="${Tp}" x2="${L}" y2="${B}" stroke="${C.axis}" stroke-width="2"/>`;
 const t0=1.25, cloudy=[4,5]; // nights starting at these days fully cloudy? use night 5
 const pts=[];
 for(let t=0;t<=t1;t+=1/96){const fr=t%1; if(fr>0.5)continue; if(t>=5&&t<5.5)continue; if(t>=2&&t<2.18)continue; pts.push([t,algol(t,t0)+0.018*gauss()]);}
 pts.forEach(([t,f])=>{b+=`<circle cx="${X(t)}" cy="${Y(f)}" r="3.6" fill="${C.blue}"/>`;});
 // annotations
 const m1=t0,m2=t0+P;
 const ya=Y(0.25);
 b+=`<line x1="${X(m1)}" y1="${ya}" x2="${X(m2)}" y2="${ya}" stroke="${C.cream}" stroke-width="3" marker-start="url(#ah-cream)" marker-end="url(#ah-cream)"/>`;
 b+=`<line x1="${X(m1)}" y1="${Y(0.33)+14}" x2="${X(m1)}" y2="${ya+12}" stroke="${C.cream}" stroke-width="1.5" stroke-dasharray="4 4"/><line x1="${X(m2)}" y1="${Y(0.3)}" x2="${X(m2)}" y2="${ya+12}" stroke="${C.cream}" stroke-width="1.5" stroke-dasharray="4 4"/>`;
 b+=T((X(m1)+X(m2))/2,ya-14,'Περίοδος: 2 ημ. 20 ώρ. 49 λεπ.',{size:23,anchor:'middle',fill:C.cream,weight:'bold'});
 // depth
 const xd=X(m1)-70;
 b+=`<line x1="${xd}" y1="${Y(1)}" x2="${xd}" y2="${Y(0.33)}" stroke="${C.salmon}" stroke-width="3" marker-start="url(#ah-salmon)" marker-end="url(#ah-salmon)"/>`;
 b+=T(xd-12,Y(0.62),'Βάθος',{size:23,anchor:'end',fill:C.salmon,weight:'bold'});
 // scatter bracket on night 0
 const sx1=X(0.03),sx2=X(0.47);
 b+=`<path d="M${sx1},${Y(1.075)} L${sx1},${Y(1.09)} L${sx2},${Y(1.09)} L${sx2},${Y(1.075)}" fill="none" stroke="${C.teal}" stroke-width="2.5"/>`;
 b+=T((sx1+sx2)/2,Y(1.09)-12,'Διασπορά',{size:23,anchor:'middle',fill:C.teal,weight:'bold'});
 // gap night 5
 b+=`<rect x="${X(5)}" y="${Y(1.09)}" width="${X(5.5)-X(5)}" height="${Y(0.86)-Y(1.09)}" fill="none" stroke="${C.gold}" stroke-width="2.5" stroke-dasharray="7 6"/>`;
 b+=T((X(5)+X(5.5))/2,Y(0.78),'Κενό:',{size:22,anchor:'middle',fill:C.gold,weight:'bold'});
 b+=T((X(5)+X(5.5))/2,Y(0.72),'συννεφιά',{size:22,anchor:'middle',fill:C.gold});
 b+=T((L+R)/2,B+86,'Ημέρες από την έναρξη των μετρήσεων (σκούρες ζώνες: ημέρα)',{size:24,anchor:'middle',fill:C.text});
 b+=T(46,(Tp+B)/2,'Ροή (1 = εκτός έκλειψης)',{size:24,anchor:'middle',fill:C.text,extra:`transform="rotate(-90 46 ${(Tp+B)/2})"`});
 b+=T(L,50,'Προσομοιωμένες μετρήσεις του Αλγκόλ',{size:30,weight:'bold',fill:C.cream});
 out('ast27-light-curve',svg(W,H,b));}
// Figure 2: nightly sampling + alias
{const W=1360,H=1060;let b='';
 // top panel
 const L=150,R=1300,Tp=110,B=430,N=30;
 const X=n=>L+(R-L)*n/N, Y=f=>B-(B-Tp)*(f-0.2)/(1.1-0.2);
 b+=T(L,58,'Μία μέτρηση κάθε νύχτα στις 22:00',{size:30,weight:'bold',fill:C.cream});
 for(const f of [0.4,0.6,0.8,1.0]){b+=`<line x1="${L}" y1="${Y(f)}" x2="${R}" y2="${Y(f)}" stroke="${C.grid}" stroke-width="1" opacity="0.5"/>`;b+=T(L-14,Y(f)+8,f.toFixed(1).replace('.',','),{size:22,anchor:'end',fill:C.axis});}
 let d='';for(let t=0;t<=N;t+=0.004){d+=(t?'L':'M')+X(t).toFixed(1)+','+Y(algol(t,0)).toFixed(1);}
 b+=`<path d="${d}" fill="none" stroke="${C.dim}" stroke-width="2.5"/>`;
 for(let n=0;n<N;n++){const f=algol(n,0);const ecl=f<0.9;b+=`<circle cx="${X(n)}" cy="${Y(f)}" r="${ecl?9:6.5}" fill="${ecl?C.salmon:C.blue}"/>`;}
 for(let n=0;n<=N;n+=5){b+=T(X(n),B+38,String(n),{size:22,anchor:'middle',fill:C.axis});}
 b+=`<line x1="${L}" y1="${B}" x2="${R}" y2="${B}" stroke="${C.axis}" stroke-width="2"/><line x1="${L}" y1="${Tp}" x2="${L}" y2="${B}" stroke="${C.axis}" stroke-width="2"/>`;
 b+=T((L+R)/2,B+78,'Νύχτες από την πρώτη μέτρηση',{size:24,anchor:'middle',fill:C.text});
 // bottom panel
 const T2=600,B2=920,h0=-6,h1=78;
 const X2=h=>L+(R-L)*(h-h0)/(h1-h0), Y2=f=>B2-(B2-T2)*(f-0.2)/(1.1-0.2);
 b+=T(L,T2-40,'Οι ίδιες μετρήσεις ταιριάζουν και σε άλλη περίοδο',{size:30,weight:'bold',fill:C.cream});
 for(const f of [0.4,0.6,0.8,1.0]){b+=`<line x1="${L}" y1="${Y2(f)}" x2="${R}" y2="${Y2(f)}" stroke="${C.grid}" stroke-width="1" opacity="0.5"/>`;b+=T(L-14,Y2(f)+8,f.toFixed(1).replace('.',','),{size:22,anchor:'end',fill:C.axis});}
 const Pa=1/(1/P+1);
 let d1='',d2='';for(let h=h0;h<=h1;h+=0.05){const t=h/24;d1+=(d1?'L':'M')+X2(h).toFixed(1)+','+Y2(algol(t,0)).toFixed(1);d2+=(d2?'L':'M')+X2(h).toFixed(1)+','+Y2(algol(t,0,Pa)).toFixed(1);}
 b+=`<path d="${d2}" fill="none" stroke="${C.gold}" stroke-width="3" stroke-dasharray="9 6"/>`;
 b+=`<path d="${d1}" fill="none" stroke="${C.blue}" stroke-width="3.5"/>`;
 for(const h of [0,24,48,72]){const f=algol(h/24,0);b+=`<circle cx="${X2(h)}" cy="${Y2(f)}" r="10" fill="${f<0.9?C.salmon:C.text}" stroke="${C.bg}" stroke-width="2"/>`;}
 for(const h of [0,12,24,36,48,60,72]){b+=T(X2(h),B2+38,String(h),{size:22,anchor:'middle',fill:C.axis});}
 b+=`<line x1="${L}" y1="${B2}" x2="${R}" y2="${B2}" stroke="${C.axis}" stroke-width="2"/><line x1="${L}" y1="${T2}" x2="${L}" y2="${B2}" stroke="${C.axis}" stroke-width="2"/>`;
 b+=T((L+R)/2,B2+78,'Ώρες από το ελάχιστο της Δευτέρας στις 22:00',{size:24,anchor:'middle',fill:C.text});
 // legend
 const lx=60,ly=B2+130;
 b+=`<line x1="${lx}" y1="${ly-8}" x2="${lx+50}" y2="${ly-8}" stroke="${C.blue}" stroke-width="4"/>`+T(lx+64,ly,'Αλγκόλ, περίοδος 2 ημ. 20 ώρ. 49 λεπ.',{size:22,fill:C.blue});
 b+=`<line x1="${lx+600}" y1="${ly-8}" x2="${lx+650}" y2="${ly-8}" stroke="${C.gold}" stroke-width="4" stroke-dasharray="9 6"/>`+T(lx+664,ly,'Υποθετικό άστρο, περίοδος 17 ώρ. 48 λεπ.',{size:22,fill:C.gold});
 b+=T(40,(Tp+B)/2,'Ροή',{size:24,anchor:'middle',fill:C.text,extra:`transform="rotate(-90 40 ${(Tp+B)/2})"`});
 b+=T(40,(T2+B2)/2,'Ροή',{size:24,anchor:'middle',fill:C.text,extra:`transform="rotate(-90 40 ${(T2+B2)/2})"`});
 out('ast27-nightly-sampling',svg(W,H,b));}
