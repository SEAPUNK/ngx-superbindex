const { buildSync, transformSync } = require('esbuild')
const { minify: minifyXml } = require('minify-xml')
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const { version } = require('./package.json')

const src = join(__dirname, 'src')
const output = join(__dirname, 'public')

const read = name => readFileSync(join(src, name), 'utf8')
const bundle = entryPoint => buildSync({
    bundle: true,
    entryPoints: [join(src, entryPoint)],
    format: 'iife',
    minify: true,
    write: false,
}).outputFiles[0].text.trim()

const minifyCss = code => transformSync(code, { loader: 'css', minify: true }).code.trim()

const values = {
    script: bundle('main.js'),
    style: minifyCss(read('main.css')),
    version,
}

const stylesheet = minifyXml(read('main.xslt'))
    .replace(/\{\{(\w+)\}\}/g, (match, key) => values[key] ?? match)

mkdirSync(output, { recursive: true })
writeFileSync(join(output, 'superbindex.xslt'), stylesheet)
