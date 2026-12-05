const { transformSync } = require('esbuild')
const { minify: minifyXml } = require('minify-xml')
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const { version } = require('./package.json')

const src = join(__dirname, 'src')
const output = join(__dirname, 'public')

const read = name => readFileSync(join(src, name), 'utf8')
const minify = (code, loader) => transformSync(code, { loader, minify: true }).code.trim()

const values = {
    script: minify(read('main.js'), 'js'),
    style: minify(read('main.css'), 'css'),
    version,
}

const stylesheet = minifyXml(read('main.xslt'))
    .replace(/\{\{(\w+)\}\}/g, (match, key) => values[key] ?? match)

mkdirSync(output, { recursive: true })
writeFileSync(join(output, 'superbindex.xslt'), stylesheet)
