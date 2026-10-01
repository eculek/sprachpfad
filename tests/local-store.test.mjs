import test from 'node:test';
import assert from 'node:assert/strict';
import {readState,commitSync,STORAGE_KEY} from '../lib/local-store.mjs';
const memory=()=>{const values=new Map();return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};};
test('Answers persist across store instances and profiles remain separate',()=>{const storage=memory();const state=readState(storage);const next=commitSync(state.revision,{type:'start',mode:'daily',profileId:'kind-6'},storage);assert.equal(readState(storage).sessions[0].id,next.sessions[0].id);assert.equal(readState(storage).profiles[1].lessons,0);});
test('Stale tabs cannot overwrite a newer saved state',()=>{const storage=memory();readState(storage);commitSync(0,{type:'start',mode:'daily',profileId:'kind-6'},storage);assert.throws(()=>commitSync(0,{type:'profile',profileId:'kind-6',name:'Changed',level:2},storage),/anderen Tab/);assert.equal(readState(storage).profiles[0].name,'Kind 1');});
test('Corrupt storage is preserved, never silently reset',()=>{const storage=memory();storage.setItem(STORAGE_KEY,'bad data');assert.throws(()=>readState(storage),/unverändert/);assert.equal(storage.getItem(STORAGE_KEY),'bad data');});
test('Quota error leaves the previous state intact',()=>{const storage=memory();readState(storage);storage.setItem=()=>{throw Error('quota');};assert.throws(()=>commitSync(0,{type:'start',profileId:'kind-6',mode:'daily'},storage),/konnte nicht speichern/);assert.equal(readState(storage).revision,0);});
