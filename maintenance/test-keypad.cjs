const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const elems=new Map(),storage={};
function el(s){if(!elems.has(s))elems.set(s,{innerHTML:'',textContent:'',style:{},hidden:false,dataset:{},addEventListener(){},focus(){},scrollIntoView(){},querySelector:el,querySelectorAll(){return []},parentElement:{}});return elems.get(s)}
const context=vm.createContext({console,assert,document:{querySelector:el,addEventListener(){}},window:{scrollTo(){}},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},clearTimeout(){},setTimeout(){return 0}});
vm.runInContext(['levels.js','app.js'].map(x=>fs.readFileSync(path.join(__dirname,'../public',x),'utf8')).join('\n'),context);
vm.runInContext(`
let cb=null,title='';
showModal=(t,b,a,c)=>{title=t;cb=c};showPaperwork=(t,b,a,c)=>{title=t;cb=c};closeModal=()=>{};notify=()=>{};
const submit=(data={})=>{assert.equal(typeof cb,'function',title);const f=cb;cb=null;f(data)};
const type=v=>String(v).split('').forEach(k=>handleKey(k));
const drain=()=>{while(operationFlow){const o=operationFlow,f=o.fields[o.index];assert(hintSteps().length);if(f.kind==='choice'){for(let n=0;n<f.value;n++)handleKey('next')}else if(f.kind!=='money'||f.value!==0)type(f.value);handleKey('pay')}};
for(let i=0;i<50;i++){
 start(i);
 while(page==='game'){
  const s=step(),j=stepIndex;
  assert(hintSteps().length>0);
  assert(!hintMarkup().includes('undefined'));
  if(s.type==='sale'){
   if(s.initial){for(const id of Object.keys(cart)){selectedLine(id);if(!(id in s.items))handleKey('remove');else if(cart[id].qty!==s.items[id]){type(String(s.items[id]).replace('.',','));handleKey(P[id].unit==='kg'?'weight':'qty')}}}
   else for(const [id,q] of Object.entries(s.items)){
    type(s.need?.includes('ean')?P[id].ean:id);handleKey(s.need?.includes('ean')?'EAN':'PLU');
    if(P[id].unit==='kg'){type(String(q).replace('.',','));handleKey('weight')}
    else if(q>1){type(q);handleKey('qty')}
   }
   if(s.need?.includes('search'))events.add('search');
   if(s.discount){selectedLine(s.discount.id);type(s.discount.pct);handleKey('discount')}
   if(s.nip){if(s.initialNip){handleKey('nip');handleKey('clear')}type(s.nip);handleKey('nip');assert.equal(nip,s.nip)}
   assert(validateCart(),current().title);
   handleKey('pay');
   if(s.reject){drain();submit()}
   drain();
   if(s.method==='cash'||s.method==='split'){if(s.method==='split')submit()}
   else{submit();submit()}
   assert(payment.authorized);submit();
  }else{
   handleKey('menu');const idx=ops.findIndex(o=>o[0]===s.type);for(let n=0;n<idx;n++)handleKey('next');handleKey('pay');
   if(s.type==='refund'||s.type==='mistake')submit({receipt:s.receipt,date:s.date,item:s.item,amount:amount(s.amount),reason:s.type==='mistake'?String(s.correct):s.reason,proof:'on'});
   else {
    assert(operationFlow,current().title);
    while(operationFlow){const o=operationFlow,f=o.fields[o.index];assert(hintSteps().length>0);if(f.kind==='choice'){for(let n=0;n<f.value;n++)handleKey('next')}else if(f.kind!=='money'||f.value!==0)type(f.value);handleKey('pay')}
   }
  }
  assert.equal(errors,0,'level '+(i+1)+' step '+(j+1));assert(page==='result'||stepIndex===j+1);
 }
 assert.equal(best(i),3);
}
assert.equal(sum(LEVELS.map((_,i)=>best(i))),150);
assert.equal(JSON.parse(localStorage.getItem(KEY))[50],3);
const receipt37=originalReceipt(LEVELS[36].steps[0]);
assert(receipt37.includes('R-137')&&receipt37.includes('23%')&&receipt37.includes(money(243)));
const receipt38=originalReceipt(LEVELS[37].steps[0]);
assert(receipt38.includes(money(3999))&&receipt38.includes(money(748))&&receipt38.includes('częściowym'));
assert.equal(vatFor(1500,P['504']),280);
const receipt39=originalReceipt(LEVELS[38].steps[0]);
assert(receipt39.includes(money(1498))&&receipt39.includes('2 ×'));
assert.equal(todayLabel(),new Date().toLocaleDateString('pl-PL',{day:'2-digit',month:'2-digit',year:'numeric'}));
const fields={'[name="item"]':{value:''},'[name="amount"]':{value:''},'#paperVatRate':{},'#paperVatAmount':{}},listeners={};
bindPaperTax({querySelector:k=>fields[k],addEventListener:(k,fn)=>listeners[k]=fn});
assert.equal(fields['#paperVatAmount'].value,'');
fields['[name="item"]'].value='504';fields['[name="amount"]'].value='15,00';listeners.input();
assert.equal(fields['#paperVatRate'].value,'23%');assert.equal(fields['#paperVatAmount'].value,'2,80');
fields['[name="item"]'].value='104';listeners.change();assert.equal(fields['#paperVatRate'].value,'5%');assert.equal(fields['#paperVatAmount'].value,'0,71');
fields['[name="amount"]'].value='abc';listeners.input();assert.equal(fields['#paperVatAmount'].value,'');
for(const l of LEVELS)for(const s of l.steps)if(['refund','mistake'].includes(s.type))assert.equal(paperTax(s.item,amount(s.amount)).vat,amount(vatFor(s.amount,P[s.item])));
for(const idx of [38,39]){
 start(idx);const s=step();assert.equal(s.options.length,3);assert.equal(new Set(s.options).size,3);
 opDialog('mistake');const data={receipt:s.receipt,item:s.item,amount:amount(s.amount),reason:String((s.correct+1)%3),proof:'on'};
 submit(data);assert.equal(stepIndex,0);assert.equal(errors,1);
 opDialog('mistake');submit({...data,reason:String(s.correct),amount:'1,00'});assert.equal(stepIndex,0);assert.equal(errors,2);
 opDialog('mistake');submit({...data,reason:String(s.correct)});assert.equal(stepIndex,1);
}
for(const mode of ['cents','decimal']){
 start(49);moneyMode=mode;let done=false;
 operationFlow={title:'Rozliczenie gotówki',fields:[{label:'Wartość różnicy',kind:'money',value:0}],context:'',done:()=>{done=true},index:0,input:'',choice:0};
 renderKeypad();assert.equal($('#keyBuffer').textContent,'0,00 zł');handleKey('pay');assert(done);assert.equal(errors,0);
 operationFlow={title:'Rozliczenie gotówki',fields:[{label:'Wartość różnicy',kind:'money',value:100}],context:'',done:()=>{},index:0,input:'',choice:0};
 handleKey('pay');assert(operationFlow);assert.equal(errors,1);
}
console.log('PASS 50 levels, 150 stars, keypad operations, hints and stored progress');
`,context);
