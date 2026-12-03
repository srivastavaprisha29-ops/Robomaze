import test from 'node:test';
import assert from 'node:assert/strict';
import {createSkinSelection} from '../skins.mjs';
test('locked selection rejected',()=>{const s=createSkinSelection(null,{});assert.equal(s.select('legend'),false);assert.equal(s.current().id,'classic');});
test('earned selection persists',()=>{let saved;const storage={getItem:()=>saved,setItem:(k,v)=>saved=v};const records={dance:{best:120}};assert.equal(createSkinSelection(storage,records).select('rose'),true);assert.equal(createSkinSelection(storage,records).current().id,'rose');assert.equal(createSkinSelection(storage,{}).current().id,'classic');});
