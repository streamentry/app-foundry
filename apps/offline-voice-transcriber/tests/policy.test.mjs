import test from 'node:test';import assert from 'node:assert/strict';import {recommended,compatible,gib,srt} from '../src/policy.ts';import {parseWav,mono16k} from '../src/wav.ts';
test('safe memory tiers',()=>{assert.equal(recommended(null),'tiny');assert.equal(recommended(3*gib),'tiny');assert.equal(recommended(4*gib),'base');assert.equal(compatible(5.5,4*gib),false);assert.equal(compatible(0,null),true);});
test('SRT uses centiseconds and excludes invalid segments',()=>assert.equal(srt([{text:'Hi',t0:0,t1:125},{text:'bad',t0:2,t1:1}]),'1\n00:00:00,000 --> 00:00:01,250\nHi\n'));
test('WAV rejects non-RIFF',()=>assert.throws(()=>parseWav(new Uint8Array(44),44)));
test('PCM stereo downmix',()=>{const b=new Uint8Array(4);const d=new DataView(b.buffer);d.setInt16(0,16384,true);d.setInt16(2,-16384,true);assert.deepEqual([...mono16k(b,2,16000)],[0]);});
