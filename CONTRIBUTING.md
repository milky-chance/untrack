# Contributing to Untrack

Start with a link that does not behave as expected. A clear report is useful even if you do not write code.

## Reporting a link

1. Look for an existing issue for the same site and behavior.
2. Build a minimal example using a fictional account, product ID and values like `demo`. Confirm that this example reproduces the problem. If you cannot anonymize it, describe the shape of the link instead.
3. Include the example, expected result, actual result and browser. Mention any timestamp, playlist, search term or product option that should survive.

Never post original personal links, screenshots of private pages, signed URLs, account IDs, cookies, tokens, local paths or log dumps. Use the repository's private reporting option if available for sensitive reports, not a public issue.

## Sending a change

- Use Node.js 24 and `npm ci`. Run `npm test` before editing.
- Start with an offline regression test that fails for the behavior you want to change. Add a control case for a clean link that must not change.
- Keep ambiguous parameter names scoped to the specific host or path. Preserve values that affect where the link goes or what the recipient sees.
- Update the explanation of a removed field in `public/explain.js` where appropriate. Test any resolution changes with synthetic responses, never real shared URLs.
- Run `npm test` and `npm run build`, then try the example locally with `npm run dev`.
- Keep the pull request focused. Describe the difference, why it matters and the checks you ran. Do not commit generated files or local configuration.

Contributions are made under Apache-2.0. Keep applicable upstream notices and describe any modifications to upstream files.
