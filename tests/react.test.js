import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { frontendFiles, dist } from '../server/frontend.js';
import { metadata } from '../frontend/src/forms/metadata.js';
import { messages } from '../app/i18n.js';

test('React metadata whitelist cannot issue a stock, archive or version edit', () => {
  const original = { name:'Cable', categoryId:'network', price:'9.75', reorderLevel:null };
  const values = new Map(Object.entries({...original, price:'۱۲٫۵۰', reorderLevel:'٠٫٠٠١',
    quantity:'100', current_stock:'100', archived:true, version:'override'}));
  assert.deepEqual(metadata('materials',values,original),{body:{price:'12.50',reorderLevel:'0.001'}});
  values.set('price','۹٫۸۸۸');
  assert.deepEqual(metadata('materials',values,original),{field:'price',code:'invalidDecimal'});
});

test('Vite emits distinct login and inventory entry points without backend configuration', async () => {
  const {login,inventory}=frontendFiles();
  for (const group of [login,inventory]) {
    assert.ok([...group].some(file=>file.endsWith('.js')));
    assert.ok([...group].some(file=>file.endsWith('.css')));
    for (const file of group) {
      const code = await readFile(resolve(dist,file),'utf8');
      assert.doesNotMatch(code,/PGPASSWORD|SESSION_SECRET|DATABASE_URL|VITE_[A-Z_]+|postgres(ql)?:\/\//);
      assert.doesNotMatch(code,/Central inventory|Shared securely through the university server|ready for review by a fluent/i);
      if (group===login) {
        assert.equal(inventory.has(file),false);
        assert.doesNotMatch(code,/\/api\/stock-operations|university_it_pending_request_v1/);
      }
    }
  }
  for (const id of ['centralInventory','centralHint','reviewTranslation']) assert.equal(Object.hasOwn(messages,id),false);
});

test('worker activation removes only superseded KDRU cache generations', async () => {
  const events = {}, deleted = [];
  let done, claimed = false;
  vm.runInNewContext(await readFile('service-worker.js','utf8'), {
    URL, Set, self:{location:{origin:'https://inventory.test'},clients:{claim:()=>{claimed=true;}},
      addEventListener:(event,handler)=>{events[event]=handler;}},
    caches:{keys:async()=>['kdru-public-v1','university-it-shell-legacy','kdru-public-v2','unrelated'],
      delete:async key=>deleted.push(key)}
  });
  events.activate({waitUntil:task=>{done=task;}});
  await done;
  assert.deepEqual(deleted,['kdru-public-v1','university-it-shell-legacy']);
  assert.equal(claimed,true);
});
