#!/usr/bin/env node
// Fails on the common ways product code leaves the Xerobi design system.
// It is a text check, not a proof: the design-qa checklist still applies.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const rules = [
  ['hex or rgb colour: use a token role', /#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b|\b(?:rgb|hsl)a?\(/],
  ['arbitrary value: use a token', /(?<=[\s'"`:])-?[a-z][a-z-]*-\[[^\]]+\]/],
  ['numeric spacing or size step: use the named scale', /(?<=[\s'"`:])-?(?:p|px|py|pt|pb|ps|pe|m|mx|my|mt|mb|ms|me|gap|gap-x|gap-y|h|w|size|top|z)-(?:[1-9]\d*|\d+\.5)(?=[\s'"`])/],
  ['default Tailwind palette: use a semantic colour', /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/],
  ['font size utility: use a type role', /(?<=[\s'"`:])text-(?:xs|sm|base|lg|xl|[2-9]xl)(?=[\s'"`])/],
  ['physical direction utility: use start and end', /(?<=[\s'"`:])(?:ml|mr|pl|pr|left|right)-(?:space|\d|auto)|(?<=[\s'"`:])text-(?:left|right)(?=[\s'"`])/],
  ['native control: use @xerobi/ui', /<(?:button|input|select|textarea|dialog)[\s>/]/],
]

const roots = process.argv.slice(2).length ? process.argv.slice(2) : ['src']
const files = roots.flatMap((root) =>
  readdirSync(root, { recursive: true })
    .filter((f) => /\.(tsx?|css)$/.test(f) && !f.includes('.gen.') && !f.includes('node_modules'))
    .map((f) => join(root, f)),
)
const found = files.flatMap((file) =>
  readFileSync(file, 'utf8')
    .split('\n')
    .flatMap((line, index) =>
      line.includes('design-allow:')
        ? []
        : rules.filter(([, pattern]) => pattern.test(line)).map(([why]) => `${file}:${index + 1}  ${why}`),
    ),
)
if (found.length) {
  console.error(found.join('\n'))
  process.exit(1)
}
console.error(`design audit: ${files.length} files clean`)
