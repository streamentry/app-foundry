import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {test} from 'node:test';
const read=path=>JSON.parse(readFileSync(new URL('../../'+path,import.meta.url),'utf8'));
const catalog=read('docs/ideas/ideas.json');
const lock=read('package-lock.json');
test('ASO cohort: 15 new free research apps plus 5 promotions cover ranks 1–20',()=>{
  const cohort=catalog.ideas.filter(x=>x.aso);
  assert.equal(cohort.length,15);
  const ranks=[...cohort.map(x=>x.aso.rank),...catalog.asoCohort.promotions.map(p=>p.rank)].sort((a,b)=>a-b);
  assert.deepEqual(ranks,Array.from({length:20},(_,i)=>i+1));
  for(const [i,idea] of cohort.entries()){
    assert.equal(idea.id,String(121+i));
    const dir='apps/ideas/'+idea.slug;
    const app=read(dir+'/app.json'),pkg=read(dir+'/package.json'),store=read(dir+'/store.json');
    assert.equal(store.title,idea.name);
    assert.equal(app.expo.name,idea.name);
    assert.ok(store.title.length<=30,store.title);
    assert.ok(store.subtitle.length<=30,store.subtitle);
    assert.ok(store.googlePlayShortDescription.length<=80);
    assert.equal(store.priceHypothesis.implemented,false);
    assert.equal(store.priceHypothesis.monthlyUSD,0,'New apps launch free');
    assert.equal(store.status,'draft-unverified-do-not-publish');
    for(const f of ['DESIGN.md','README.md','QA-checklist.md'])assert.ok(existsSync(new URL('../../'+dir+'/'+f,import.meta.url)),dir+'/'+f);
    assert.equal(lock.packages[dir]?.name,pkg.name,'lockfile missing '+dir);
  }
  for(const p of catalog.asoCohort.promotions)assert.ok(existsSync(new URL('../../'+p.target,import.meta.url)),p.target);
});
