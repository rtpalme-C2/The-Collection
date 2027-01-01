const fs = require('fs'), vm = require('vm'), assert = require('assert');
const html = fs.readFileSync(require('path').join(__dirname, '..', 'the-collection.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
function setup() {
  const storage = new Map([['tc_gh_pat','test-token']]), calls = [], responses = [];
  const ctx = vm.createContext({console, URLSearchParams, TextDecoder, Uint8Array, atob, btoa,
    document:{addEventListener(){},getElementById(){return {classList:{add(){},remove(){}},style:{}}}},
    window:{addEventListener(){},location:{search:''}},location:{search:''},
    localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
    setTimeout:()=>1,clearTimeout(){},
    fetch:async(url,options={})=>{calls.push({url,options}); if(!responses.length)throw Error('Unexpected fetch');return await responses.shift();}
  });
  vm.runInContext(script,ctx);
  vm.runInContext("render=()=>{};setSyncStatus=(s,l)=>{globalThis.status=l};showToast=(m)=>{globalThis.toast=m};migrateItems=()=>false;",ctx);
  return {ctx,calls,responses,storage,run:code=>vm.runInContext(code,ctx)};
}
function remote(text,sha='s1') {return {ok:true,status:200,json:async()=>({sha,encoding:'base64',content:Buffer.from(text).toString('base64')})};}
function good(items=[],version=2){return JSON.stringify({_version:version,items});}
function saved(sha='s2'){return {ok:true,status:200,json:async()=>({content:{sha}})};}
(async()=>{
  for(const text of ['[]','null','true','"text"','{broken','',good([], '1'),good([{id:'a'},{id:'a'}])]) {
    const t=setup(); t.responses.push(remote(text)); await t.run('syncFromGitHub()');
    assert.equal(t.calls.length,1);assert(t.run('dataLocked'));assert(!t.run('pushAllowed()'));
  }
  for(const items of [[],[{id:'future'}]]) {
    const t=setup();t.responses.push(remote(good(items,3)));await t.run('syncFromGitHub()');
    assert(t.run('dataLocked'));assert.equal(t.calls.length,1);
  }
  {
    const t=setup();t.run("items=[{id:'cached'}]");t.responses.push(remote(good()));
    await t.run('syncFromGitHub()');assert.equal(t.run('items.length'),0);assert.equal(t.calls.length,1);
  }
  {
    const t=setup();t.responses.push(remote(good([{id:'a',name:'old'}])));await t.run('syncFromGitHub()');
    t.run("items[0].name='local';scheduleSave()");t.responses.push({ok:false,status:409});
    await t.run('saveToGitHub()');
    assert.equal(JSON.parse(t.calls[1].options.body).sha,'s1');
    assert.equal(t.calls[1].options.method,'PUT');assert(!t.run('pushAllowed()'));
    assert.equal(t.run('items[0].name'),'local');assert(t.run('localDirty'));
    t.responses.push(remote(good([{id:'a',name:'other device'}]),'newer'));
    await t.run('syncFromGitHub()');assert.equal(t.run('items[0].name'),'local');assert.equal(t.calls.length,3);
  }
  {
    const t=setup();t.responses.push(remote(good([{id:'a'}])));await t.run('syncFromGitHub()');
    t.run("items[0].name='first';scheduleSave()");
    let finish;t.responses.push(new Promise(resolve=>finish=resolve));
    const save=t.run('saveToGitHub()');
    t.run("items[0].name='second';scheduleSave()");
    await t.run('saveToGitHub()');assert.equal(t.calls.length,2);
    finish(saved());await save;assert(t.run('localDirty'));assert.equal(t.run('loadedSHA'),'s2');
    t.responses.push(saved('s3'));await t.run('saveToGitHub()');
    assert.equal(JSON.parse(t.calls[2].options.body).sha,'s2');assert(!t.run('localDirty'));
    assert.equal(JSON.parse(t.storage.get('tc-v1')).items[0].name,'second');
  }
  {
    const t=setup();t.responses.push(remote(good([{id:'a'}])));await t.run('syncFromGitHub()');
    t.run("items[0].name='offline';scheduleSave()");
    const cache=t.storage.get('tc-v1');const reload=setup();reload.storage.set('tc-v1',cache);
    reload.run('loadLocal()');reload.responses.push(remote(good([{id:'a'}])));
    reload.responses.push(saved());await reload.run('syncFromGitHub()');assert.equal(reload.run('items[0].name'),'offline');
    assert.equal(JSON.parse(reload.calls[1].options.body).sha,'s1');
  }
  {
    const t=setup();t.responses.push(remote(good([{id:'a'}])));await t.run('syncFromGitHub()');
    t.run("items[0].name='kept';scheduleSave()");t.responses.push(Promise.reject(Error('network')));
    await t.run('saveToGitHub()');assert(!t.run('pushAllowed()'));assert(t.run('localDirty'));
  }
  {
    const t=setup();t.run("items=[{id:'a'}];localTrusted=true");await t.run('saveToGitHub()');assert.equal(t.calls.length,0);
  }
  {
    const t=setup();
    t.responses.push(remote(good([{id:'a',name:'original'}])));
    await t.run('syncFromGitHub()');
    let finish;
    t.responses.push(new Promise(resolve=>finish=resolve));
    const refresh=t.run('syncFromGitHub()');
    t.run("items[0].name='pending';scheduleSave()");
    await t.run('saveToGitHub()');
    assert.equal(t.calls.length,2);
    t.run("inventoryDrafts.set('inventory-session-note','draft')");
    finish(remote(good([{id:'a',name:'original'}])));
    await refresh;
    assert(t.run('localDirty && saveTimer'));
    assert(t.run('refreshBlocked()'));
    t.run("inventoryDrafts.clear()");
    t.responses.push(saved());
    await t.run('saveToGitHub()');
    assert.equal(JSON.parse(t.calls[2].options.body).sha,'s1');
  }
  {
    const t=setup();
    t.responses.push(remote(good([{id:'a'},{id:'b'},{id:'c'}])));
    await t.run('syncFromGitHub()');
    t.run("items.splice(1);scheduleSave();loadLocal()");
    t.responses.push(remote(good([{id:'a'},{id:'b'},{id:'c'}])));
    await t.run('syncFromGitHub()');
    assert.equal(t.calls.length,2);
    assert(t.run('localDirty'));
    assert.match(t.ctx.status,/Save blocked/);
  }
  {
    const t=setup();
    t.responses.push(remote(good([{id:'a',name:'original'}])));
    await t.run('syncFromGitHub()');
    t.run("items[0].name='pending';scheduleSave()");
    t.responses.push(remote(good([{id:'a',name:'original'}])));
    await t.run('syncFromGitHub({replaceLocal:true})');
    assert.equal(t.calls.length,2);
    assert.equal(t.run('items[0].name'),'original');
    assert(!t.run('localDirty'));
    assert.throws(()=>t.run("assertNoBackupCredentials({items:[{access_token:'secret'}]})"),/credentials/);
  }
  {
    const t=setup();
    t.ctx.confirm=()=>true;
    t.run("downloadBackup=()=>{globalThis.exported=JSON.stringify(inventoryEnvelope())}");
    const before=good([{id:'a',name:'current',retailValue:49.99,retailCurrency:'USD'}]);
    const incoming=good([{id:'a',name:'restored',cost:19.95}]);
    t.responses.push(remote(before,'baseline'));
    await t.run('syncFromGitHub()');
    for(const invalid of [good([],2),good([{id:'a'}],3),good([{id:'a',access_token:'fixture'}])]){
      t.ctx.backup={files:[{size:invalid.length,text:async()=>invalid}],value:'fixture.json'};
      await t.run('restoreBackup(backup)');
      assert.equal(t.calls.length,1);
      assert.equal(t.run('items[0].name'),'current');
    }
    t.ctx.backup={files:[{size:incoming.length,text:async()=>incoming}],value:'fixture.json'};
    t.responses.push(remote(before,'baseline'));
    await t.run('restoreBackup(backup)');
    assert.equal(t.calls.length,2);
    assert.equal(JSON.parse(t.ctx.exported).items[0].retailValue,49.99);
    assert(!t.ctx.exported.includes('test-token'));
    assert.equal(t.run('items[0].name'),'restored');
    assert(t.run('localDirty'));
    t.responses.push({ok:false,status:409});
    await t.run('saveToGitHub()');
    assert.equal(JSON.parse(t.calls[2].options.body).sha,'baseline');
    assert(t.run('localDirty'));
    assert(!t.run('pushAllowed()'));
  }
  console.log('Sync regression checks passed: invalid files, future versions, empty inventory, stale writes, concurrent edits, reload recovery, network failure and unverified cache.');
})().catch(e=>{console.error(e);throw e;});
