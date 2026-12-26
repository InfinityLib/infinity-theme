import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const cssRoot = join(root, 'src/css')
const indexPath = join(cssRoot, 'index.css')

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? walk(join(directory, entry.name))
      : [join(directory, entry.name)],
  )
}

const cssFiles = walk(cssRoot)
  .filter((file) => file.endsWith('.css'))
  .sort()
const relativeCss = (file) => relative(cssRoot, file).split(sep).join('/')
const read = (file) => readFileSync(file, 'utf8')
const indexSource = read(indexPath)
const importPattern = /@import\s+'\.\/([^']+)';/g
const imports = [...indexSource.matchAll(importPattern)].map((match) => match[1])

function definedCustomProperties() {
  const names = new Set()
  for (const file of cssFiles) {
    const source = read(file)
    for (const match of source.matchAll(/(--it-[a-z0-9-]+)\s*:/g)) names.add(match[1])
    for (const match of source.matchAll(/@property\s+(--it-[a-z0-9-]+)/g)) names.add(match[1])
  }
  return names
}

function usedCustomProperties() {
  const names = new Set()
  for (const file of cssFiles) {
    const source = read(file)
    for (const match of source.matchAll(/var\(\s*(--it-[a-z0-9-]+)/g)) names.add(match[1])
  }
  return names
}

test('declares the cascade layers in the canonical order', () => {
  const firstStatement = indexSource
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .trimStart()
    .split(/\r?\n/)[0]
    .trim()

  assert.equal(firstStatement, '@layer it.tokens, it.base, it.variants, it.overrides;')
})

test('imports every CSS file exactly once and only from index.css', () => {
  const expected = cssFiles
    .map(relativeCss)
    .filter((file) => file !== 'index.css')

  assert.deepEqual([...imports].sort(), expected)
  assert.equal(new Set(imports).size, imports.length)

  for (const file of cssFiles) {
    if (file === indexPath) continue
    assert.equal(
      /@import\s/.test(read(file)),
      false,
      `${relativeCss(file)} must not contain @import`,
    )
  }
})

test('orders tokens and base, then skins, then contracts', () => {
  const positions = imports.map((file, index) => ({ file, index }))
  const groups = {
    foundations: positions.filter(
      ({ file }) =>
        file === 'properties.css' || file.startsWith('tokens/') || file.startsWith('base/'),
    ),
    skins: positions.filter(({ file }) => file.startsWith('style/')),
    contracts: positions.filter(({ file }) => file.startsWith('components/')),
  }

  assert.equal(
    groups.foundations.length + groups.skins.length + groups.contracts.length,
    imports.length,
    'every import belongs to foundations, skins or contracts',
  )
  assert.ok(groups.foundations.length > 0 && groups.skins.length > 0 && groups.contracts.length > 0)

  const lastFoundations = Math.max(...groups.foundations.map(({ index }) => index))
  const firstSkin = Math.min(...groups.skins.map(({ index }) => index))
  const lastSkin = Math.max(...groups.skins.map(({ index }) => index))
  const firstContract = Math.min(...groups.contracts.map(({ index }) => index))

  assert.ok(lastFoundations < firstSkin, 'foundations must precede skins')
  assert.ok(lastSkin < firstContract, 'skins must precede contracts')
})

test('binds every consumed --it-* variable somewhere in the stylesheet graph', () => {
  const defined = definedCustomProperties()
  const used = usedCustomProperties()
  const missing = [...used].filter((name) => !defined.has(name)).sort()

  assert.deepEqual(missing, [])
})

test('keeps contracts structural: no raw colours, imports, :root or !important', () => {
  const components = cssFiles.filter((file) => relativeCss(file).startsWith('components/'))

  for (const file of components) {
    const source = read(file)
    const name = relativeCss(file)
    assert.match(source, /@layer it\.(base|variants|overrides)/, `${name} uses a theme layer`)
    assert.doesNotMatch(
      source,
      /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|oklch\(/,
      `${name} must not hold raw colours`,
    )
    assert.doesNotMatch(source, /@import\b/, `${name} must not use @import`)
    assert.doesNotMatch(source, /:root\b/, `${name} must stay scoped, not declare :root`)
    assert.doesNotMatch(source, /!important/, `${name} must not use !important`)
  }
})

test('binds skins in the tokens layer and keeps tokens brand-neutral', () => {
  const skins = cssFiles.filter((file) => relativeCss(file).startsWith('style/'))
  const tokenFiles = cssFiles.filter(
    (file) =>
      relativeCss(file) === 'properties.css' ||
      relativeCss(file).startsWith('tokens/') ||
      relativeCss(file).startsWith('style/'),
  )

  for (const file of skins) {
    assert.match(read(file), /@layer it\.tokens/, `${relativeCss(file)} binds values in it.tokens`)
    assert.doesNotMatch(read(file), /:root\b/, `${relativeCss(file)} must not declare :root`)
  }

  for (const file of tokenFiles) {
    const source = read(file)
    assert.doesNotMatch(source, /@font-face/, `${relativeCss(file)} must not ship a typeface`)
    assert.doesNotMatch(
      source,
      /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/,
      `${relativeCss(file)} must use token syntax, not raw hex/rgb colours`,
    )
    assert.doesNotMatch(source, /!important/, `${relativeCss(file)} must not use !important`)
  }
})

test('declares the package entry points on the CSS source', () => {
  const pkg = JSON.parse(read(join(root, 'package.json')))
  const entry = './src/css/index.css'

  assert.equal(pkg.exports['.'].default, entry)
  assert.equal(pkg.style, entry)
  assert.ok(pkg.files.includes('src'))
  assert.equal(pkg.dependencies, undefined)
})
