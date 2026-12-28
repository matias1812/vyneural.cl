import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// A deliberate rebrand needs its own review and update of these guardrails.
const path = name => new URL('../'+name, import.meta.url);
const text = name => readFileSync(path(name),'utf8');
const sha = name => createHash('sha256').update(readFileSync(path(name))).digest('hex');

test('site and generator keep the same dark/cosmic Vyneural palette',()=>{
  const variables = {'--bg':'#0b0d1a','--text':'#eef0ff','--text-dim':'#9aa0c3','--accent':'#a78bfa'};
  for(const name of ['src/style.css','src/site.css']){
    const root = text(name).match(/:root\s*\{([\s\S]*?)\}/)?.[1];
    assert.ok(root,name);
    for(const [key,value] of Object.entries(variables)){
      assert.match(root,new RegExp(key+'\\s*:\\s*'+value+'\\s*;'),name+' '+key);
    }
    assert.match(root,/color-scheme:\s*dark\s*;/,name);
  }
});
test('public and admin navigation retain the official icon and wordmark',()=>{
  for(const name of ['index.html','admin.html']){
    const html=text(name);
    assert.match(html,/<a class="site-brand"[^>]*>[\s\S]{0,200}<img src="\/icons\/icon-192\.png"/,name);
    assert.match(html,/Vyneural/,name);
  }
});
test('official visual assets are not silently replaced',()=>{
  assert.equal(sha('public/icons/icon-192.png'),'6611f0a6877007fef5d1879d18bdc49f18d19eb1aeb7e84d840edf82532927f8');
  assert.equal(sha('public/icons/icon-512.png'),'9a6a406bd8ef72b4330979aaeb8dc6c43da02d9735bea9dc9e4eefb9fd8baa42');
  assert.equal(sha('public/icon.svg'),'8523656c11a06840ebaaeabd2ced9067af7d6318ea68ff8a8f9f841a6d70804d');
});
