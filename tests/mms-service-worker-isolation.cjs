const vm=require('node:vm');const fs=require('node:fs');const assert=require('node:assert/strict');
const tests=[]; const handlers={}; const stored=new Map();const deleted=[];let fail=false;
const origin='https://opulenzo-create.github.io';const makeResp=x=>({ok:true,body:x,clone(){return makeResp(x)}});
const cache={addAll:async()=>{},put:async(k,v)=>stored.set(typeof k==='string'?k:k.url,v),match:async k=>stored.get(typeof k==='string'?k:k.url)};
vm.runInNewContext(fs.readFileSync(__dirname+'/../sw.js','utf8'),{URL,self:{registration:{scope:origin+'/'},location:{origin},addEventListener:(k,v)=>handlers[k]=v,skipWaiting:()=>{},clients:{claim:()=>{}}},caches:{open:async()=>cache,keys:async()=>['mms-old','mms-20261205-isolated','postflow-cache'],delete:async k=>deleted.push(k)},fetch:async r=>{if(fail)throw Error('offline');return makeResp(r.url)}});
function route(path,mode='navigate',method='GET'){let promise;handlers.fetch({request:{url:new URL(path,origin).href,mode,method},respondWith:p=>promise=p});return promise}
async function test(name,fn){await fn();tests.push(name)}
(async()=>{
await test('Postflow homepage bypass',()=>assert.equal(route('/postflow/'),undefined));
await test('Postflow without trailing slash bypass',()=>assert.equal(route('/postflow'),undefined));
await test('Postflow privacy bypass',()=>assert.equal(route('/postflow/privacy.html'),undefined));
await test('Postflow terms bypass',()=>assert.equal(route('/postflow/terms.html'),undefined));
await test('Postflow favicon bypass',()=>assert.equal(route('/postflow/postflow-original-mark.png','no-cors'),undefined));
await test('TikTok verification bypass',()=>assert.equal(route('/postflow/tiktokNew.txt','cors'),undefined));
await test('Other application bypass',()=>assert.equal(route('/brainboost-demo/'),undefined));
await test('POST bypass',()=>assert.equal(route('/','navigate','POST'),undefined));
await test('MMS navigation online',async()=>assert.equal((await route('/')).body,origin+'/'));
await test('Guest navigation isolated',async()=>{assert.equal((await route('/guest.html?invite=abc')).body,origin+'/guest.html?invite=abc');assert.equal(stored.get(origin+'/').body,origin+'/')});
await test('MMS offline fallback correct',async()=>{fail=true;assert.equal((await route('/')).body,origin+'/');assert.equal((await route('/guest.html')).body,origin+'/guest.html?invite=abc');fail=false});
await test('Only old MMS caches deleted',async()=>{let p;handlers.activate({waitUntil:x=>p=x});await p;assert.deepEqual(deleted,['mms-old'])});
console.log(tests.length+' tests passed\n'+tests.join('\n'));
})().catch(e=>{console.error(e);process.exit(1)});
