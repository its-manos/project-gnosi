const {C,T,svg,out}=require('./common.cjs');
// Panel A: doubling distance
{const W=1360,H=820;let b='';
b+=T(60,70,'Διπλάσια απόσταση, ίδιο φως',{size:34,weight:'bold',fill:C.cream});
const sx=110,cy=300,d1=560,d2=1010,h1=90;
// cone
b+=`<polygon points="${sx},${cy} ${d2},${cy-2*h1} ${d2},${cy+2*h1}" fill="${C.gold}" opacity="0.10"/>`;
for(let i=0;i<=4;i++){const y=cy-2*h1+i*h1;b+=`<line x1="${sx}" y1="${cy}" x2="${d2}" y2="${y}" stroke="${C.gold}" stroke-width="2" opacity="0.75"/>`;}
b+=`<circle cx="${sx}" cy="${cy}" r="22" fill="${C.gold}"/>`;b+=T(sx,cy+60,'Άστρο',{size:24,anchor:'middle',fill:C.gold});
b+=`<line x1="${d1}" y1="${cy-h1}" x2="${d1}" y2="${cy+h1}" stroke="${C.blue}" stroke-width="8"/>`;
b+=`<line x1="${d2}" y1="${cy-2*h1}" x2="${d2}" y2="${cy+2*h1}" stroke="${C.salmon}" stroke-width="8"/>`;
b+=T(d1,cy-h1-22,'απόσταση d',{size:24,anchor:'middle',fill:C.blue,weight:'bold'});
b+=T(d2,cy-2*h1-22,'απόσταση 2d',{size:24,anchor:'middle',fill:C.salmon,weight:'bold'});
// frontal views
const fy=560;
const sq=(x,y,s,col,n,hl)=>{let o=`<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${hl?col:C.panel}" fill-opacity="${hl?0.22:1}" stroke="${col}" stroke-width="3"/>`;const k=Math.sqrt(n);for(let i=0;i<k;i++)for(let j=0;j<k;j++)o+=`<circle cx="${x+(i+0.5)*s/k}" cy="${y+(j+0.5)*s/k}" r="6" fill="${C.gold}"/>`;return o;};
b+=sq(d1-60,fy,120,C.blue,16,false);
b+=T(d1,fy+160,'1 m² δέχεται 16 ακτίνες',{size:22,anchor:'middle',fill:C.text});
b+=T(d1,fy+192,'ροή F',{size:26,anchor:'middle',fill:C.blue,weight:'bold'});
for(let i=0;i<2;i++)for(let j=0;j<2;j++)b+=sq(d2-120+i*120,fy-60+j*120,120,C.salmon,4,i===0&&j===0);
b+=T(d2,fy+220,'κάθε 1 m² δέχεται 4 ακτίνες',{size:22,anchor:'middle',fill:C.text});
b+=T(d2,fy+252,'ροή F/4',{size:26,anchor:'middle',fill:C.salmon,weight:'bold'});
b+=T(60,fy+40,'Όψη από',{size:22,fill:C.axis});b+=T(60,fy+68,'τη μεριά',{size:22,fill:C.axis});b+=T(60,fy+96,'του άστρου',{size:22,fill:C.axis});
b+=T(470,470,'Η ίδια ενέργεια σε τετραπλάσια επιφάνεια',{size:22,anchor:'middle',fill:C.cream});
out('ast26-inverse-square',svg(W,H,b));}
// Panel B: dust
{const W=1360,H=700;let b='';
b+=T(60,70,'Σκόνη στη διαδρομή',{size:34,weight:'bold',fill:C.cream});
const sx=110,cy=330,d1=1080,h=100;
b+=`<circle cx="${sx}" cy="${cy}" r="22" fill="${C.gold}"/>`;b+=T(sx,cy+60,'Άστρο',{size:24,anchor:'middle',fill:C.gold});
// dust cloud
const cx0=560;
b+=`<ellipse cx="${cx0}" cy="${cy}" rx="170" ry="150" fill="#8a7a6a" opacity="0.28"/>`;
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
for(let i=0;i<160;i++){const a=rnd()*2*Math.PI,r=Math.sqrt(rnd());b+=`<circle cx="${cx0+160*r*Math.cos(a)}" cy="${cy+140*r*Math.sin(a)}" r="${1.5+rnd()*2.5}" fill="#c9b8a0" opacity="0.55"/>`;}
b+=T(cx0,cy-170,'Νέφος διαστρικής σκόνης',{size:24,anchor:'middle',fill:'#d9c8ae',weight:'bold'});
// rays: 8 rays to the square
const ys=[-3.5,-2.5,-1.5,-0.5,0.5,1.5,2.5,3.5].map(k=>cy+k*h/4);
ys.forEach((yt,i)=>{const fate=[ 'ok','abs','ok','sca','ok','abs','ok','sca'][i];
 const mx=cx0+ (i%2?30:-40);const my=cy+(yt-cy)*(mx-sx)/(d1-sx);
 if(fate==='ok'){b+=`<line x1="${sx}" y1="${cy}" x2="${d1}" y2="${yt}" stroke="${C.gold}" stroke-width="2.5"/>`;}
 else if(fate==='abs'){b+=`<line x1="${sx}" y1="${cy}" x2="${mx}" y2="${my}" stroke="${C.gold}" stroke-width="2.5"/>`;b+=`<g stroke="${C.salmon}" stroke-width="3"><line x1="${mx-8}" y1="${my-8}" x2="${mx+8}" y2="${my+8}"/><line x1="${mx-8}" y1="${my+8}" x2="${mx+8}" y2="${my-8}"/></g>`;}
 else {const ex=mx+260,ey=my+(yt<cy?-200:200);b+=`<line x1="${sx}" y1="${cy}" x2="${mx}" y2="${my}" stroke="${C.gold}" stroke-width="2.5"/><line x1="${mx}" y1="${my}" x2="${ex}" y2="${ey}" stroke="${C.gold}" stroke-width="2.5" stroke-dasharray="7 6" marker-end="url(#ah-gold)"/>`;}
});
b+=T(cx0-10,cy+210,'✕ απορρόφηση',{size:22,anchor:'middle',fill:C.salmon});
b+=T(cx0+330,cy-215,'σκέδαση',{size:22,anchor:'middle',fill:C.gold});
b+=T(cx0+330,cy+240,'σκέδαση',{size:22,anchor:'middle',fill:C.gold});
b+=`<line x1="${d1}" y1="${cy-h}" x2="${d1}" y2="${cy+h}" stroke="${C.blue}" stroke-width="8"/>`;
b+=T(d1+20,cy-h-20,'1 m² σε απόσταση d',{size:22,fill:C.blue,anchor:'middle'});
b+=T(d1+20,cy+h+44,'ροή μικρότερη από F',{size:26,fill:C.blue,anchor:'middle',weight:'bold'});
b+=T(60,H-40,'Η παράλλαξη δεν αλλάζει. Η ροή μειώνεται.',{size:26,fill:C.cream,weight:'bold'});
out('ast26-dust',svg(W,H,b));}
