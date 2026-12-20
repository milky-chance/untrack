import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { compiledRulesSource } from '../scripts/compile.mjs';
import { BUILTIN_RULES } from '../public/rules.js';
import { untrack } from '../public/engine.js';

const source = compiledRulesSource(BUILTIN_RULES);
const { BUILTIN_RULES: compiled } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));

test('compile every built-in rule without shipping a script string', () => {
  assert.equal(compiled.length, BUILTIN_RULES.length);
  for (const [i, rule] of compiled.entries()) {
    assert.equal(typeof rule.fn, 'function');
    assert.equal(rule.script, '');
    assert.equal(rule.id, BUILTIN_RULES[i].id);
    assert.equal(rule.enabled, BUILTIN_RULES[i].enabled);
  }
});

test('compiled and source rules agree on the test corpus, offline', async () => {
  const links = new Set();
  for (const name of readdirSync('test').filter((n) => n.endsWith('.test.mjs'))) {
    const text = readFileSync(`test/${name}`, 'utf8');
    for (const hit of text.matchAll(/https?:\/\/[^\s'"`<>)\]]+/g)) links.add(hit[0].replace(/[.,;]+$/, ''));
  }
  assert.ok(links.size > 100, `Expected broad coverage; found ${links.size} links`);
  const run = async (text, rules) => {
    const r = await untrack(text, rules.filter((v) => v.enabled), { expand: async (url) => ({ url, hops: [] }) });
    return { text: r.text, links: r.links.map((l) => ({ ...l, steps: l.steps.map(({ rule, ...step }) => step) })) };
  };
  for (const link of [...links, [...links].slice(0, 40).join(' and ')]) {
    assert.deepEqual(await run(link, compiled), await run(link, BUILTIN_RULES));
  }
});
