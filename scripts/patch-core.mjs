// Backport upstream 3c7d293's wasm32 CardData offsets to published 0.1.2.
// The upstream npm release currently predates this fix. Fail closed if it changes.
import {readFileSync,writeFileSync} from 'node:fs';
const path='node_modules/ocgcore-wasm/dist/index.js';
let source=readFileSync(path,'utf8');
const from='e.setUint32(48,t.rscale??0,!0),e.setUint32(52,t.link_marker??0,!0)';
const to='e.setUint32(44,t.rscale??0,!0),e.setUint32(48,t.link_marker??0,!0)';
if(source.includes(from))source=source.replace(from,to);
else if(!source.includes(to))throw new Error('Unknown ocgcore-wasm CardData layout; review upstream before upgrading.');
writeFileSync(path,source);
// Backport upstream 1dabded's SELECT_SUM decoder so unsupported sum prompts
// stop cleanly instead of desynchronizing the following engine messages.
const sumFrom='selects:Array.from({length:e.u32()},()=>({code:e.u32(),controller:e.u8(),location:e.u8(),sequence:e.u32(),amount:e.u32()})),selects_must:Array.from({length:e.u32()},()=>({code:e.u32(),controller:e.u8(),location:e.u8(),sequence:e.u32(),amount:e.u32()}))';
const sumTo='selects_must:Array.from({length:e.u32()},()=>({code:e.u32(),...p(e),amount:e.u32()})),selects:Array.from({length:e.u32()},()=>({code:e.u32(),...p(e),amount:e.u32()}))';
if(source.includes(sumFrom))source=source.replace(sumFrom,sumTo);
else if(!source.includes(sumTo))throw new Error('Unknown SELECT_SUM decoder; review upstream.');
// The published opcode helper tests the card code instead of its attribute.
// Card name announcements must use the same predicate as the duel core.
const attributeFrom='case l.ISATTRIBUTE:if(o.length>=1){let c=o.pop();o.push((BigInt(e.code)&c)!=0n?1n:0n)}';
const attributeTo='case l.ISATTRIBUTE:if(o.length>=1){let c=o.pop();o.push((BigInt(e.attribute)&c)!=0n?1n:0n)}';
if(source.includes(attributeFrom))source=source.replace(attributeFrom,attributeTo);
else if(!source.includes(attributeTo))throw new Error('Unknown announce-card attribute predicate; review upstream.');
// SORT_CARD responses are a bare int8 permutation. 0.1.2 prepends the length, so
// the core rejects every explicit card order with MSG_RETRY.
const sortFrom='t.i8(e.order.length);for(let r of e.order)t.i8(r);break;';
const sortTo='for(let r of e.order)t.i8(r);break;';
if(source.includes(sortFrom))source=source.replace(sortFrom,sortTo);
else if(!source.includes(sortTo))throw new Error('Unknown SORT_CARD response encoder; review upstream.');
// MSG_SHUFFLE_SET_CARD stores a uint8 count, then every "from", then every "to".
// 0.1.2 reads a uint32 count of interleaved pairs and always throws "eof".
const shuffleFrom='cards:Array.from({length:e.u32()},()=>({from:p(e),to:p(e)}))';
const shuffleTo='cards:(()=>{let n=e.u8(),a=Array.from({length:n},()=>p(e));return a.map(x=>({from:x,to:p(e)}))})()';
if(source.includes(shuffleFrom))source=source.replace(shuffleFrom,shuffleTo);
else if(!source.includes(shuffleTo))throw new Error('Unknown SHUFFLE_SET_CARD decoder; review upstream.');
writeFileSync(path,source);
