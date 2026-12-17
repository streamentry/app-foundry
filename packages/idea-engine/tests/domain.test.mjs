import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ideaSpecs,findSpec,validDay,makeEntry,validateSpec,calculate,summarize,increment,ensureUnique,toCSV,daysBetween,validateBackup,toBackup} from '../src/domain.ts';

const by=(slug)=>{const spec=findSpec(slug);assert.ok(spec,'missing '+slug);return spec;};
const sample=(spec)=>{
  const v={};
  for(const f of spec.fields){
    if(f.type==='text'||f.type==='notes')v[f.key]='Sample';
    else if(f.type==='date')v[f.key]='2028-02-29';
    else if(f.type==='time')v[f.key]='09:00';
    else if(f.type==='number')v[f.key]=['threshold','target','people','cut','board','ordered','received','percent'].includes(f.key)?'10':'1';
    else if(f.type==='choice')v[f.key]=f.options[0];
  }
  if(spec.rule==='rounding'){v.clockIn='09:07';v.clockOut='17:08';v.interval='15';}
  if(spec.rule==='cash')for(const f of spec.fields)if(f.type==='number')v[f.key]='1';
  if(spec.rule==='cutlist'){v.board='100';v.cut='25';v.quantity='2';}
  return v;
};
test('all 135 specs have unique IDs and valid, distinct job-specific forms',()=>{
  assert.equal(ideaSpecs.length,135);
  assert.equal(new Set(ideaSpecs.map(s=>s.slug)).size,135);
  assert.equal(new Set(ideaSpecs.map(s=>s.id)).size,135);
  assert.ok(new Set(ideaSpecs.map(s=>s.flow)).size>=10);
  for(const spec of ideaSpecs){
    assert.doesNotThrow(()=>validateSpec(spec));
    assert.equal(findSpec(spec.slug),spec);
    const entry=makeEntry(spec,'record_'+spec.id,sample(spec));
    assert.ok(Object.keys(entry.values).length>=2);
    assert.ok(summarize(spec,[entry],'2028-02-28'));
    assert.ok(toCSV(spec,[entry]).startsWith('\uFEFF'));
    assert.deepEqual(validateBackup(spec,JSON.parse(toBackup(spec,[entry]))),[entry]);
    assert.throws(()=>validateBackup(spec,{schema:1,slug:'wrong',entries:[entry]}));
  }
});
test('calendar arithmetic handles leap days and negative countdown',()=>{
  assert.equal(validDay('2028-02-29'),true);
  assert.equal(validDay('2026-02-29'),false);
  assert.equal(daysBetween('2028-02-28','2028-03-01'),2);
  assert.equal(daysBetween('2028-03-01','2028-02-28'),-2);
});
test('cash, commissions, split, cutlist and rounded clocks calculate',()=>{
  const cash=by('cash-float-count');
  assert.equal(calculate(cash,makeEntry(cash,'cash_1',sample(cash)))?.value,186);
  const commission=by('commission-split');
  assert.equal(calculate(commission,makeEntry(commission,'com_1',{...sample(commission),amount:'100',percent:'15'}))?.value,15);
  const split=by('shared-cost-split-offline');
  assert.equal(calculate(split,makeEntry(split,'split_1',{...sample(split),amount:'100',people:'4'}))?.value,25);
  const cutlist=by('woodworking-cutlist');
  assert.equal(calculate(cutlist,makeEntry(cutlist,'cuts_1',sample(cutlist)))?.value,50);
  const round=by('timesheet-rounding');
  assert.equal(calculate(round,makeEntry(round,'round_1',sample(round)))?.value,14);
});
test('record identifiers, formula rules, uniqueness and CSV injection are validated',()=>{
  const invoice=by('invoice-number-ledger');
  const first=makeEntry(invoice,'invoice_1',{...sample(invoice),number:'ABC-001'});
  assert.throws(()=>ensureUnique(invoice,makeEntry(invoice,'invoice_2',{...sample(invoice),number:'abc-001'}),[first]));
  assert.throws(()=>makeEntry(invoice,'bad id',sample(invoice)));
  const csv=toCSV(invoice,[makeEntry(invoice,'invoice_3',{...sample(invoice),number:'=IMPORTXML("evil")'})]);
  assert.ok(csv.includes("'=IMPORTXML"));
  const counter=by('knitting-row-counter');
  const initial=makeEntry(counter,'counter_1',sample(counter));
  assert.equal(increment(initial,1).count,1);
  assert.throws(()=>increment(initial,-1));
  const backup=JSON.parse(toBackup(invoice,[first]));
  backup.entries[0].values.number=5;
  assert.throws(()=>validateBackup(invoice,backup));
});
test('no existing 10 portfolio apps were duplicated',()=>{
const existing=new Set(['shift-calendar','countdown-widget','medication-checklist','baby-feeding-log','plant-watering','pet-medication','mileage-log','warranty-tracker','cleaning-schedule','elderly-routine']);
for(const spec of ideaSpecs)assert.ok(!existing.has(spec.slug),spec.slug);
});

test('optional ledger amounts do not crash summaries or blank records',()=>{
  const spec=by('invoice-number-ledger');
  const values={...sample(spec)};
  delete values.amount;
  const row=makeEntry(spec,'no_amount',values);
  assert.equal(calculate(spec,row),null);
  assert.doesNotThrow(()=>summarize(spec,[row],'2028-02-29'));
  assert.equal(summarize(spec,[row],'2028-02-29').main,'1'); // Register displays record count, not optional amount.
});
test('backup restore rejects duplicate invoice identifiers (case-insensitive)',()=>{
  const spec=by('invoice-number-ledger');
  const first=makeEntry(spec,'invoice_a',{...sample(spec),number:'abc-01'});
  const second=makeEntry(spec,'invoice_b',{...sample(spec),number:'ABC-01'});
  const payload={schema:1,slug:spec.slug,entries:[first,second]};
  assert.throws(()=>validateBackup(spec,payload),/already recorded/);
});

test('DayTally inclusive trip days, never visa eligibility',()=>{
  const spec=by('day-tally');
  const values={...sample(spec),start:'2028-02-28',end:'2028-03-01'};
  assert.equal(calculate(spec,makeEntry(spec,'trip_1',values))?.value,3);
  assert.equal(calculate(spec,makeEntry(spec,'trip_2',{...values,end:values.start}))?.value,1);
  assert.throws(()=>makeEntry(spec,'trip_3',{...values,start:'2028-03-02'}),/Exit date/);
});
test('unit conversions use exact factors and reject unknown units',()=>{
  const spec=by('unit-converter');
  const run=(value,conversion)=>calculate(spec,makeEntry(spec,'u_1',{label:'x',value,conversion}))?.value;
  assert.equal(run('2.54','cm to in'),1);
  assert.equal(run('100','C to F'),212);
  assert.equal(run('-40','F to C'),-40);
  assert.ok(Math.abs(run('1','mi to km')-1.609344)<1e-12);
  assert.throws(()=>makeEntry(spec,'u_2',{label:'x',value:'1',conversion:'furlongs'}));
});
test('loan payment matches the standard annuity formula and validates terms',()=>{
  const spec=by('loan-calculator');
  const pay=(principal,rate,months)=>calculate(spec,makeEntry(spec,'l_1',{label:'Car',principal,rate,months}))?.value;
  assert.ok(Math.abs(pay('20000','6','60')-386.6560306)<1e-6);
  assert.equal(pay('1200','0','12'),100);
  assert.throws(()=>pay('1000','5','0.5'));
  assert.throws(()=>pay('0','5','12'));
  assert.throws(()=>pay('1000','150','12'));
});
