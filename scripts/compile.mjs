// Turn the bundled, trusted rules into functions at build time. No script
// strings from pasted URLs or remote responses are compiled by the browser.
export function compiledRulesSource(rules) {
  const items = rules.map(({ id, enabled, script }) =>
    `{ id: ${JSON.stringify(id)}, enabled: ${JSON.stringify(enabled)}, ` +
    `script: "", fn: async function (url, $) {\n${script}\n} }`
  );
  return `export const BUILTIN_RULES = [\n${items.join(',\n')}\n];\n`;
}
