import { exercises } from './content.mjs';
export { exercises };
export const skills = [
 {id:'artikel',title:'Artikel & Wörter',short:'Artikel',description:'der, die, das sicher mitlernen',rule:'Lerne ein Nomen mit seinem Artikel und Plural: der Raum – die Räume.'},
 {id:'faelle',title:'Die richtigen Fälle',short:'Fälle',description:'den, dem und die passende Ergänzung',rule:'Erst die Grundform, dann den Fall prüfen: der Bus → ich sehe den Bus → mit dem Bus.'},
 {id:'praepositionen',title:'Präpositionen',short:'Präpositionen',description:'Ort, Ziel und feste Verbindungen',rule:'Auf dem Tisch beschreibt einen Ort, auf den Tisch ein Ziel. Warten auf ist eine feste Verbverbindung.'},
 {id:'endungen',title:'Passende Endungen',short:'Endungen',description:'ein neuer Plan, mit dem neuen Plan',rule:'Achte auf die ganze Wortgruppe: der neue Plan, den neuen Plan, mit dem neuen Plan.'},
 {id:'satzbau',title:'Sätze verbinden',short:'Satzbau',description:'weil, dass und Relativsätze',rule:'Im Hauptsatz steht das gebeugte Verb an zweiter Satzgliedposition. Nach weil oder dass steht es hier am Ende.'},
 {id:'rechtschreibung',title:'Sicher schreiben',short:'Rechtschreibung',description:'Wörter prüfen, statt nur raten',rule:'Verlängern und Ableiten helfen: Hund – Hunde, Haus – Häuser. Nomen beginnen groß.'},
 {id:'lesen',title:'Lesen & verstehen',short:'Lesen',description:'Kernaussagen, Belege und Zusammenhänge',rule:'Lies in kleinen Abschnitten. Suche für deine Antwort eine Textstelle. Unterscheide Beobachtung und Vermutung.'},
 {id:'schreiben',title:'Eigene Texte',short:'Eigene Texte',description:'Gedanken formulieren und überarbeiten',rule:'Erst die Aussage, dann die Form: Schreibe deine Idee auf und prüfe anschließend zwei ausgewählte Merkmale.'}
];
export const curriculum = ['artikel','faelle','faelle','faelle','artikel','praepositionen','praepositionen','praepositionen','lesen','praepositionen','endungen','endungen','satzbau','lesen','endungen','satzbau','satzbau','rechtschreibung','lesen','satzbau'];
const itemMap=new Map(exercises.map(q=>[q.id,q]));
export function dayKey(date=new Date()){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);}
export function addDays(day,n){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
export function initialState(){return {version:1,revision:0,profiles:[{id:'kind-6',name:'Kind 1',grade:6,level:1,lessons:0,stats:{},items:{},days:{}},{id:'kind-7',name:'Kind 2',grade:7,level:2,lessons:0,stats:{},items:{},days:{}}],sessions:[]};}
export function normalize(value,caseSensitive=false){const t=String(value).normalize('NFC').replace(/\s+/g,' ').trim();return caseSensitive?t:t.toLocaleLowerCase('de-DE');}
export function evaluate(q,response){if(q.type==='writing')return null;return q.answers.some(a=>normalize(a,!!q.caseSensitive)===normalize(response,!!q.caseSensitive));}
export function skillStatus(profile,id){const s=profile.stats[id];if(id==='schreiben')return {label:'Mit Rückmeldung',score:null};if(!s?.recent?.length)return {label:'Noch entdecken',score:null};const r=s.recent.slice(-10),ok=r.filter(x=>x.ok).length;const distinct=new Set(r.map(x=>x.item)).size,days=new Set(r.map(x=>x.day)).size;return {label:r.length>=5 && ok/r.length>=.8 && distinct>=3 && days>=2?'Wird sicherer':ok/r.length>=.6?'Im Aufbau':'Gezielt üben',score:Math.round(ok/r.length*100)};}
export function dueItems(profile,day=dayKey()){return exercises.filter(q=>q.type!=='writing'&&profile.items[q.id]?.due<=day);}
export function focusSkill(profile){if(profile.lessons<20)return curriculum[profile.lessons];const nonwriting=skills.filter(s=>s.id!=='schreiben');return [...nonwriting].sort((a,b)=>(skillStatus(profile,a.id).score??-1)-(skillStatus(profile,b.id).score??-1))[0].id;}
function hash(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;return h>>>0;}
export function shuffledOptions(q,seed=''){return q.options.map((v,i)=>({v,n:hash(seed+q.id+i)})).sort((a,b)=>a.n-b.n).map(x=>x.v);}
export function shuffledTokens(q,seed=''){return q.tokens.map((t,i)=>({t,i,n:hash(seed+q.id+i)})).sort((a,b)=>a.n-b.n);}
function choose(pool,profile,n,seed,used,day){return [...pool].filter(q=>!used.has(q.id)).sort((a,b)=>{const sa=profile.items[a.id],sb=profile.items[b.id];const priority=s=>s?.due<=day?(s.stage===0?0:1):s?3:2;return priority(sa)-priority(sb)||(sa?.attempts??0)-(sb?.attempts??0)||hash(seed+a.id)-hash(seed+b.id);}).slice(0,n);}
export function buildQueue(profile,mode,skill,day,seed){
 const available=exercises.filter(q=>q.level<=profile.level),used=new Set(),queue=[];
 const push=qs=>{for(const q of qs){if(!used.has(q.id)){queue.push({id:q.id,retry:false});used.add(q.id);}}};
 if(mode==='skill'){push(choose(available.filter(q=>q.skill===skill),profile,skill==='schreiben'?1:6,seed,used,day));return queue;}
 push([...dueItems(profile,day)].filter(q=>q.level<=profile.level).sort((a,b)=>profile.items[a.id].due.localeCompare(profile.items[b.id].due)).slice(0,3));
 const focus=focusSkill(profile);
 push(choose(available.filter(q=>q.skill===focus && q.skill!=='lesen'),profile,4,seed,used));
 const story=Math.floor(profile.lessons/5)%8;
 push(choose(available.filter(q=>q.skill==='lesen'&&q.story===story),profile,focus==='lesen'?4:2,seed,used));
 push(choose(available.filter(q=>q.skill==='rechtschreibung'),profile,2,seed,used));
 if(queue.length<9)push(choose(available.filter(q=>q.skill==='faelle'),profile,9-queue.length,seed,used));
 push(available.filter(q=>q.type==='writing'&&q.story===story));
 return queue;
}
export function currentSession(state,profileId){return [...state.sessions].reverse().find(s=>s.profileId===profileId&&!s.completedAt)||null;}
export function applyAction(input,action,now=new Date()){
 const state=structuredClone(input),day=dayKey(now);
 const profile=state.profiles.find(p=>p.id===action.profileId);
 if(!profile)throw new Error('Dieses Profil wurde nicht gefunden.');
 if(action.type==='profile'){
   if(typeof action.name!=='string'||!action.name.trim()||action.name.trim().length>30||![1,2].includes(action.level))throw new Error('Bitte gib einen Namen mit höchstens 30 Zeichen und eine Lernstufe an.');
   profile.name=action.name.trim();profile.level=action.level;return state;
 }
 if(action.type==='start'){
   if(currentSession(state,profile.id))return state;
   if(!['daily','skill'].includes(action.mode)||action.mode==='skill'&&!skills.some(s=>s.id===action.skill))throw new Error('Bitte wähle einen Lernbereich.');
   if(action.mode==='daily'&&state.sessions.some(s=>s.profileId===profile.id&&s.mode==='daily'&&s.completedAt&&dayKey(new Date(s.completedAt))===day))throw new Error('Deine Tageslektion ist geschafft. Du kannst jetzt gezielt üben.');
   const id=crypto.randomUUID();const queue=buildQueue(profile,action.mode,action.skill,day,id);
   state.sessions.push({id,profileId:profile.id,mode:action.mode,skill:action.mode==='daily'?focusSkill(profile):action.skill,day,queue,index:0,results:[],draft:'',startedAt:now.toISOString(),completedAt:null,seconds:0});
   if(state.sessions.length>100){const removable=state.sessions.findIndex(s=>s.completedAt);if(removable>=0)state.sessions.splice(removable,1);}
   return state;
 }
 const session=state.sessions.find(s=>s.id===action.sessionId&&s.profileId===profile.id);
 if(!session)throw new Error('Die Lektion wurde nicht gefunden. Bitte lade neu.');
 if(action.type==='review'){
   const r=session.results.find(r=>r.index===action.index&&itemMap.get(r.itemId)?.type==='writing');
   if(!r||!['reviewed','practice'].includes(action.review))throw new Error('Diese Rückmeldung ist ungültig.');
   r.review=action.review;return state;
 }
 if(session.completedAt)throw new Error('Diese Lektion ist bereits abgeschlossen.');
 if(action.index!==session.index)throw new Error('Die Lektion wurde auf einem anderen Gerät weitergeführt. Bitte lade neu.');
 const item=session.queue[session.index],q=itemMap.get(item.id);
 if(action.type==='draft'){
   if(q.type!=='writing'||typeof action.response!=='string'||action.response.length>4000)throw new Error('Der Entwurf ist ungültig.');
   session.draft=action.response;return state;
 }
 const existing=session.results.find(r=>r.index===session.index);
 if(action.type==='advance'){if(!existing)throw new Error('Prüfe zuerst deine Antwort.');session.index++;session.draft='';if(session.index>=session.queue.length)complete();return state;}
 if(action.type!=='answer')throw new Error('Diese Aktion ist nicht verfügbar.');
 if(existing)return state;
 if(typeof action.response!=='string'||!action.response.trim()||action.response.length>4000)throw new Error('Bitte gib zuerst eine Antwort ein.');
 if(q.type==='writing'&&action.response.trim().length<15)throw new Error('Schreibe bitte mindestens einen vollständigen Satz.');
 if(q.type==='choice'&&!action.giveUp&&!q.options.includes(action.response))throw new Error('Bitte wähle eine der Antworten.');
 const correct=action.giveUp?false:evaluate(q,action.response),hinted=!!action.hinted;
 session.results.push({index:session.index,itemId:q.id,response:action.response,correct,hinted,retry:item.retry,day,review:q.type==='writing'?'pending':null});
 session.seconds+=Math.max(0,Math.min(300,Number(action.seconds)||0));
 const ps=profile.stats[q.skill]??{tries:0,independent:0,assisted:0,recent:[]};profile.stats[q.skill]=ps;
 if(!item.retry){
   ps.tries++;if(correct&&!hinted)ps.independent++;if(correct&&hinted)ps.assisted++;
   if(correct!==null){ps.recent.push({item:q.id,day,ok:correct&&!hinted});ps.recent=ps.recent.slice(-20);
    const old=profile.items[q.id]??{attempts:0,stage:0,lastDay:'',due:day};const firstToday=old.lastDay!==day;
    old.attempts++;if(!correct||hinted){old.stage=0;old.due=addDays(day,1);}else if(firstToday){old.stage=Math.min(4,old.stage+1);old.due=addDays(day,[1,1,3,7,14][old.stage]);}old.lastDay=day;profile.items[q.id]=old;
   }
 }
 if(correct===false&&!item.retry&&session.queue.filter(x=>x.retry).length<2)session.queue.push({id:q.id,retry:true});
 return state;
 function complete(){session.completedAt=now.toISOString();if(session.mode==='daily')profile.lessons++;const d=profile.days[day]??{lessons:0,seconds:0};d.lessons++;d.seconds+=session.seconds;profile.days[day]=d;}
}
