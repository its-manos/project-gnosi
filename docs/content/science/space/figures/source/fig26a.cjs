const {C,T,svg,out}=require('./common.cjs');
const W=1360,H=900;
let b='';
// background stars row
const bgY=120;
const bgStars=[150,240,360,470,520,640,700,770];
bgStars.forEach((x,i)=>{b+=`<circle cx="${x}" cy="${bgY+(i%3)*14}" r="${4+(i%2)*2}" fill="${C.text}" opacity="0.85"/>`});
b+=T(460,60,'Μακρινά άστρα του υποβάθρου',{size:26,anchor:'middle',fill:C.axis});
// geometry
const sun=[460,690],R=190,ej=[sun[0]-R,690],ejul=[sun[0]+R,690],star=[460,390];
b+=`<ellipse cx="${sun[0]}" cy="${sun[1]}" rx="${R}" ry="70" fill="none" stroke="${C.grid}" stroke-width="2.5" stroke-dasharray="8 8"/>`;
// sight lines extended to y=bgY
function ext(e){const dx=star[0]-e[0],dy=star[1]-e[1];const t=(bgY+14-e[1])/dy;return [e[0]+dx*t,bgY+14];}
const pj=ext(ej),pjul=ext(ejul);
b+=`<line x1="${ej[0]}" y1="${ej[1]}" x2="${pj[0]}" y2="${pj[1]}" stroke="${C.blue}" stroke-width="3"/>`;
b+=`<line x1="${ejul[0]}" y1="${ejul[1]}" x2="${pjul[0]}" y2="${pjul[1]}" stroke="${C.salmon}" stroke-width="3"/>`;
// apparent positions
b+=`<circle cx="${pj[0]}" cy="${pj[1]}" r="13" fill="none" stroke="${C.blue}" stroke-width="3"/>`;
b+=`<circle cx="${pjul[0]}" cy="${pjul[1]}" r="13" fill="none" stroke="${C.salmon}" stroke-width="3"/>`;
b+=T(pj[0]+22,pj[1]+50,'Θέση τον Ιανουάριο',{size:22,fill:C.blue});
b+=T(pjul[0]-22,pjul[1]+50,'Θέση τον Ιούλιο',{size:22,fill:C.salmon,anchor:'end'});
// line star->sun
b+=`<line x1="${star[0]}" y1="${star[1]}" x2="${sun[0]}" y2="${sun[1]}" stroke="${C.cream}" stroke-width="2" stroke-dasharray="6 7"/>`;
// angle arc p at star between down (to sun) and to Jan earth
const ang=a=>[star[0]+70*Math.cos(a),star[1]+70*Math.sin(a)];
const a1=Math.PI/2,a2=Math.atan2(ej[1]-star[1],ej[0]-star[0]);
const [x1,y1]=ang(a1),[x2,y2]=ang(a2);
b+=`<path d="M${x1},${y1} A70,70 0 0 1 ${x2},${y2}" fill="none" stroke="${C.gold}" stroke-width="4"/>`;
b+=T(444,505,'p',{size:30,weight:'bold',fill:C.gold,anchor:'middle',extra:'font-style="italic"'});
b+=T(360,525,'p: ετήσια παράλλαξη',{size:22,fill:C.gold,anchor:'end'});
// star
b+=`<circle cx="${star[0]}" cy="${star[1]}" r="12" fill="${C.cream}"/>`;
b+=T(star[0]+24,star[1]-8,'Κοντινό άστρο',{size:26,weight:'bold',fill:C.cream});
// sun
b+=`<circle cx="${sun[0]}" cy="${sun[1]}" r="26" fill="${C.gold}"/>`;
b+=T(sun[0]-40,sun[1]+8,'Ήλιος',{size:24,anchor:'end',fill:C.gold});
// 1 au segment sun->jul
b+=`<line x1="${sun[0]+30}" y1="${sun[1]}" x2="${ejul[0]-16}" y2="${ejul[1]}" stroke="${C.text}" stroke-width="2.5" marker-start="url(#ah-text)" marker-end="url(#ah-text)"/>`;
b+=T((sun[0]+ejul[0])/2+6,sun[1]-16,'1 au',{size:24,anchor:'middle',weight:'bold'});
// earths
for(const [e,lab,col] of [[ej,'Γη, Ιανουάριος',C.blue],[ejul,'Γη, Ιούλιος',C.salmon]]){b+=`<circle cx="${e[0]}" cy="${e[1]}" r="15" fill="${col}"/>`;b+=T(e[0],e[1]+112,lab,{size:24,anchor:'middle',fill:col,weight:'bold'});}
b+=T(40,H-30,'Το σχήμα δεν είναι υπό κλίμακα.',{size:21,fill:C.axis});
// inset photos
const fx=900,fw=380,fh=270;
const frame=(y,title,col,starX,ghostX)=>{let s=`<rect x="${fx}" y="${y}" width="${fw}" height="${fh}" rx="10" fill="${C.panel}" stroke="${col}" stroke-width="2.5"/>`;
 s+=T(fx,y-16,title,{size:24,weight:'bold',fill:col});
 [[0.18,0.25],[0.72,0.2],[0.5,0.82],[0.86,0.66]].forEach(([u,v])=>{s+=`<circle cx="${fx+u*fw}" cy="${y+v*fh}" r="5" fill="${C.text}" opacity="0.85"/>`});
 if(ghostX!=null){s+=`<circle cx="${fx+ghostX*fw}" cy="${y+0.5*fh}" r="10" fill="none" stroke="${C.axis}" stroke-width="2" stroke-dasharray="4 4"/>`;s+=`<line x1="${fx+ghostX*fw-14}" y1="${y+0.5*fh}" x2="${fx+starX*fw+16}" y2="${y+0.5*fh}" stroke="${C.axis}" stroke-width="2" stroke-dasharray="6 5" marker-end="url(#ah-axis)"/>`;}
 s+=`<circle cx="${fx+starX*fw}" cy="${y+0.5*fh}" r="10" fill="${C.cream}"/>`;return s;};
b+=frame(120,'Φωτογραφία Ιανουαρίου',C.blue,0.64,null);
b+=frame(500,'Φωτογραφία Ιουλίου',C.salmon,0.34,0.64);
b+=T(fx+fw/2,500+fh+44,'Η διακεκομμένη γραμμή δείχνει τη μετατόπιση.',{size:20,fill:C.axis,anchor:'middle'});
out('ast26-parallax',svg(W,H,b));
