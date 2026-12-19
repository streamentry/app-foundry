import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const read=path=>JSON.parse(readFileSync(new URL('../../'+path,import.meta.url),'utf8'));
const cohort=read('docs/ideas/subscription-cohort.json');
const catalog=read('docs/ideas/ideas.json');
const lock=read('package-lock.json');
test('20 subscription apps match catalog, lock and unverified listing drafts',()=>{
  assert.equal(cohort.candidates.length,20);
  assert.equal(catalog.ideas.length,135);
  assert.equal(catalog.count,135);
  assert.equal(new Set(cohort.candidates.map(x=>x.title)).size,20);
  for(const [i,c] of cohort.candidates.entries()){
    assert.equal(c.id,String(101+i));
    assert.equal(c.rank,i+1);
    assert.equal(catalog.ideas.find(x=>x.slug===c.slug)?.id,c.id);
    const dir='apps/ideas/'+c.slug;
    const app=read(dir+'/app.json'),pkg=read(dir+'/package.json'),store=read(dir+'/store.json');
    assert.equal(store.title,c.title);
    assert.equal(app.expo.name,c.title);
    assert.ok(store.title.length<=30);
    assert.ok(store.subtitle.length<=30);
    assert.ok(store.googlePlayShortDescription.length<=80);
    assert.equal(store.priceHypothesis.implemented,false);
    assert.equal(store.status,'draft-unverified-do-not-publish');
    assert.equal(lock.packages[dir].name,pkg.name);
    assert.equal(lock.packages['node_modules/'+pkg.name].resolved,dir);
    assert.deepEqual(lock.packages[dir].dependencies,pkg.dependencies);
  }
});
