import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {OcgMessageType as M} from 'ocgcore-wasm';
import {makePrompt} from '../src/prompts.js';

test('choice buttons are never passed the array index as the short-label flag',()=>{
  const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
  assert.doesNotMatch(app,/\.map\(choiceButton\)/);
});

test('system options for adding to hand or sending to the GY are named',()=>{
  const p=makePrompt({type:M.SELECT_OPTION,player:0,options:[573n,574n]},{});
  assert.deepEqual(p.choices.map(c=>c.label),['패에 넣는다','묘지로 보낸다']);
});
