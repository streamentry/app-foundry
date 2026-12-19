/* eslint-disable @typescript-eslint/no-require-imports -- plain Node CommonJS test run with `node test.cjs`. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const html=fs.readFileSync(__dirname+'/index.html','utf8'),storage=new Map(),app={innerHTML:''}
const context=vm.createContext({TextEncoder,document:{getElementById:()=>app},window:{scrollTo(){}},localStorage:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)},clearInterval(){},setInterval(){return 1},confirm:()=>true})
const run=s=>vm.runInContext(s,context,{timeout:2000})
run(html.split('<script>')[1].split('</script>')[0])
assert.equal(run('new Set(items.map(x=>x.id)).size'),25)
const expected={85:'2 × 25.67',86:'Difference 3.00',90:'B costs less',97:'100 USD → 2500000.00 VND',98:'Included tax 20.00',381:'Margin 38%',121:'Total 100 kg',153:'5 ft 0 7/8 in',154:'44 bags',217:'10 spans of 2.3 m',241:'Overall 7.79',265:'Hyperfocal 10.46667',270:'2.88 GB',275:'12.72 to 1',292:'Train · 7.83',295:'2026-12-28',304:'94.00%',310:'Austen, Jane. Emma. John Murray, 1816.',401:'"cups":2',407:'2023-11-14T22:13:20',408:'XOR  37',422:'U+2615  e2 98 95',425:'apple\nfig\npear',459:'Dough 885 g',460:'Scale × 2.32764'}
for(const [id,result] of Object.entries(expected)){
 const out=run('current=items.find(t=>t.id==='+id+');compute(current,Object.values(current.fields).map(String))')
 assert.ok(out.includes(result),id+' '+out)
 assert.throws(()=>run('compute(current,Object.keys(current.fields).map(()=>""))'))
}
assert.throws(()=>run('items.find(t=>t.id===85).run(22,0,0,0)'))
assert.throws(()=>run('date("2026-02-30")'))
assert.equal(run('items.find(t=>t.id===275).run("#000000","#ffffff")').split(' ')[0],'21.00')
console.log('25 examples, 25 blank inputs and edge cases passed')
