import {initialState,applyAction} from './learning.mjs';
export const STORAGE_KEY='sprachpfad-progress-v1';
export function readState(storage=globalThis.localStorage){
 try{
  const raw=storage.getItem(STORAGE_KEY);
  if(raw===null){const state=initialState();storage.setItem(STORAGE_KEY,JSON.stringify(state));return state;}
  const state=JSON.parse(raw);
  if(state.version!==1||!Number.isInteger(state.revision)||!Array.isArray(state.sessions)||!Array.isArray(state.profiles)||state.profiles.length!==2||!['kind-6','kind-7'].every(id=>state.profiles.some(p=>p.id===id&&p.stats&&p.items&&p.days)))throw Error('invalid');
  return state;
 }catch{throw Error('Der gespeicherte Lernstand kann nicht gelesen werden. Bitte prüfe die Speicherfreigabe des Browsers. Vorhandene Daten bleiben unverändert.');}
}
export function commitSync(revision,action,storage=globalThis.localStorage){
 const state=readState(storage);
 if(state.revision!==revision)throw Error('Der Lernstand wurde in einem anderen Tab geändert. Bitte lade ihn neu.');
 const next=applyAction(state,action);next.revision++;
 try{storage.setItem(STORAGE_KEY,JSON.stringify(next));}catch{throw Error('Der Browser konnte nicht speichern. Prüfe freien Speicher und die Browsereinstellungen. Deine Eingabe bleibt stehen.');}
 return next;
}
export async function commitAction(revision,action){
 if(globalThis.navigator?.locks)return navigator.locks.request(STORAGE_KEY,()=>commitSync(revision,action));
 return commitSync(revision,action);
}
