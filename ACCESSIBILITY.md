# Accessibility

ninja-one-mcp is used by technicians who manage client fleets, often under
time pressure. Anyone should be able to install it, read its docs and results,
and contribute to it, whether they use a keyboard, a screen reader, zoom, high
contrast or voice control.

This document covers the parts people see: the project site, the interactive
views some MCP clients render, the text the server returns, and the docs. It
says what we aim for, what we have checked, what we know is missing, and how
to tell us about a barrier.

## Priorities

We aim for WCAG 2.2 level AA on the site and the views. That is a goal, not a
claim: no formal evaluation has been done, and we will not claim conformance
until one is, with its scope, date, method and evaluator stated here.

What we put first:

- **Keyboard.** Every control on the site and in the views works without a
  mouse, in a sensible order, with a visible focus ring.
- **Screen readers.** Real headings, labelled controls, tables with header
  cells, and decorative images hidden from assistive technology.
- **Color and contrast.** Text and focus rings at AA contrast in light and
  dark themes. Read, write and destructive tiers shown with a text label, not
  by color alone.
- **Plain results.** Every tool returns text that reads well aloud. A view is
  an extra, never the only way to get an answer, and every error says what to
  do next in words.
- **Plain language** in docs and error messages, with no meaning carried only
  by an icon.

## Contributor expectations

For any change people will see (site, views, tool output, docs):

- Use semantic HTML first. Add ARIA only where no native element fits.
- Check the change with the keyboard alone, and in both light and dark themes.
- Keep `prefers-reduced-motion` respected and avoid motion that conveys
  meaning.
- Give images meaningful `alt` text, or `alt=""` when decorative.
- Do not encode status only in color. Pair it with text.
- In the pull request, say what you checked and how: keyboard, screen reader
  (name and version), zoom level, or contrast tool. A screenshot is welcome
  but not required.

`npm run check` does not test accessibility today. Reviewers check the points
above by hand.

## Reporting accessibility issues

Open an issue at
https://github.com/divergeitamplifyai/ninja-one-mcp/issues/new?template=bug.yml
and put "Accessibility" in the title. If GitHub itself is hard to use for you,
say so in any channel you can reach us on and we will open the issue for you.

Useful details, all optional:

- what you were trying to do, and where (site page, view name, tool name);
- what happened, and what you expected;
- browser or MCP client, operating system, and any assistive technology;
- a screenshot or recording, if you want to share one.

You never need to tell us about a disability. Do not include credentials,
tenant ids or client data.

### Severity

Maintainers set severity during triage. You do not need to.

| Severity | Meaning | Example |
|---|---|---|
| Blocker | A task cannot be done at all with assistive technology or the keyboard. | The install tabs on the site cannot be opened by keyboard. |
| Major | A task can be done only with a lot of extra effort or help. | A view table has no header cells, so a screen reader reads a grid of numbers. |
| Minor | The task works but is harder or confusing. | A focus ring is faint in dark mode. |

### How we respond

This is a small open-source project kept by one maintainer, so we promise
what we can keep:

- We acknowledge accessibility issues within 5 business days.
- Blockers go ahead of feature work. Where a fix will take time, we suggest a
  workaround (for example, the plain-text result of the same tool).
- We comment on the issue when the status changes, and ask you to try the fix
  if you are willing.

## Ownership and maintenance

The maintainer listed in `package.json` owns accessibility for this project:
triaging reports, reviewing user-facing changes against this document, and
keeping the known limitations below current. This document is reviewed with
each minor release. If ownership changes, the new owner is named in the
changelog entry for that release.

## Supported environments

Nothing has been formally tested yet. What the site is built with today: a
skip link, visible focus rings, light and dark themes that follow the system
setting, and reduced motion when the system asks for it. Tool results are
plain text and JSON, readable by any MCP client.

Not yet checked: screen readers (VoiceOver, NVDA, JAWS), keyboard-only use
across every page, zoom and reflow, Windows high contrast mode, mobile
browsers with assistive technology, and the views as rendered inside each MCP
client. Views run in the client's own frame, so their accessibility also
depends on that client. As we check each one, we will list it here with the
date and versions.

## Known limitations

- The views have not been checked with a screen reader. Use the same tool
  without the view for plain text results.
- The site's tool catalog is a long list. Search and filters help, but
  reaching a tool by keyboard can take many steps.
- The README and site screenshots have no long descriptions. The text around
  each one says the same thing.

## Feedback and improvements

Suggestions for this document or our practices are welcome as an issue or a
pull request. For a barrier you are hitting now, use the reporting steps
above so it gets triaged.
