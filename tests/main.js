const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { chmodSync, mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { after, before, describe, it } = require('node:test')

const image = 'nginx:alpine'
const root = join(__dirname, '..')

const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8' }).trim()

const parseLinks = html => {
    const links = []

    for (const [, attributes] of html.matchAll(/<a\s([^>]*)>/g)) {
        const link = {}

        for (const [, name, value] of attributes.matchAll(/([\w-]+)="([^"]*)"/g)) {
            link[name] = value
        }

        links.push(link)
    }

    return links
}

const getTitle = html => html.match(/<title>([^<]*)<\/title>/)[1]

describe('ngx-superbindex on nginx', () => {
    let container
    let fixtures
    let origin

    const get = async path => {
        const response = await fetch(origin + path)
        const body = await response.text()

        return { body, response }
    }

    before(async () => {
        fixtures = mkdtempSync(join(tmpdir(), 'superbindex-'))

        for (const name of ['phasellus', 'fusce', 'orci']) {
            mkdirSync(join(fixtures, name))
        }

        for (const name of ['sed', 'etiam', 'pellentesque']) {
            writeFileSync(join(fixtures, name), '')
        }

        writeFileSync(join(fixtures, 'phasellus', 'nested'), '')
        writeFileSync(join(fixtures, 'sed'), Buffer.alloc(2048))
        writeFileSync(join(fixtures, 'etiam'), Buffer.alloc(1500))

        const modified = new Date('2024-03-05T14:07:09Z')

        for (const name of ['phasellus', 'fusce', 'orci', 'sed', 'etiam', 'pellentesque']) {
            utimesSync(join(fixtures, name), modified, modified)
        }

        for (const path of [fixtures, join(fixtures, 'phasellus')]) {
            chmodSync(path, 0o755)
        }

        container = docker(
            'run', '--detach', '--rm',
            '--publish', '127.0.0.1::80',
            '--volume', `${join(__dirname, 'nginx.conf')}:/etc/nginx/nginx.conf:ro`,
            '--volume', `${join(root, 'public', 'superbindex.xslt')}:/srv/superbindex.xslt:ro`,
            '--volume', `${fixtures}:/srv/www:ro`,
            image,
        )

        origin = `http://${docker('port', container, '80/tcp').split('\n')[0]}`

        for (let attempt = 0; ; attempt++) {
            try {
                await fetch(origin)
                break
            } catch (error) {
                if (attempt >= 50) {
                    throw error
                }

                await new Promise(resolve => setTimeout(resolve, 100))
            }
        }
    })

    after(() => {
        if (container) {
            docker('stop', '--time', '1', container)
        }

        if (fixtures) {
            rmSync(fixtures, { force: true, recursive: true })
        }
    })

    it('serves an html page', async () => {
        const { body, response } = await get('/')

        assert.equal(response.status, 200)
        assert.match(response.headers.get('content-type'), /^text\/html/)
        assert.ok(body.startsWith('<!DOCTYPE html>'))
        assert.doesNotMatch(body, /\{\{/)
    })

    it('lists directories before files, each with a link', async () => {
        const { body } = await get('/')

        const links = parseLinks(body).map(link => ({
            ariaLabel: link['aria-label'],
            className: link.class,
            href: link.href,
            name: link['data-name'],
        }))

        assert.deepEqual(links, [
            { ariaLabel: 'directory fusce', className: 'asset-link asset-link--directory', href: 'fusce/', name: 'fusce' },
            { ariaLabel: 'directory orci', className: 'asset-link asset-link--directory', href: 'orci/', name: 'orci' },
            { ariaLabel: 'directory phasellus', className: 'asset-link asset-link--directory', href: 'phasellus/', name: 'phasellus' },
            { ariaLabel: 'file etiam', className: 'asset-link asset-link--file', href: 'etiam', name: 'etiam' },
            { ariaLabel: 'file pellentesque', className: 'asset-link asset-link--file', href: 'pellentesque', name: 'pellentesque' },
            { ariaLabel: 'file sed', className: 'asset-link asset-link--file', href: 'sed', name: 'sed' },
        ])
    })

    it('shows size and modified date columns', async () => {
        const { body } = await get('/')

        const rows = [...body.matchAll(/<li [^>]*>([\s\S]*?)<\/li>/g)].map(([, row]) => ({
            modified: row.match(/<time [^>]*>([^<]*)<\/time>/)[1],
            name: row.match(/data-name="([^"]*)"/)[1],
            size: row.match(/<span class="asset-size">([^<]*)<\/span>/)[1],
        }))

        assert.deepEqual(rows.map(row => [row.name, row.size, row.modified]), [
            ['fusce', '-', '2024-03-05 14:07'],
            ['orci', '-', '2024-03-05 14:07'],
            ['phasellus', '-', '2024-03-05 14:07'],
            ['etiam', '1.5 KiB', '2024-03-05 14:07'],
            ['pellentesque', '0 B', '2024-03-05 14:07'],
            ['sed', '2.0 KiB', '2024-03-05 14:07'],
        ])
    })

    it('renders sortable column headers with a data-modified attribute per row', async () => {
        const { body } = await get('/')

        assert.match(body, /data-sort-key="name"/)
        assert.match(body, /data-sort-key="modified"/)
        assert.equal(body.match(/data-modified="2024-03-05T14:07:09/g).length, 6)
    })

    it('shows the current path in the title', async () => {
        assert.equal(getTitle((await get('/')).body), '/')
        assert.equal(getTitle((await get('/phasellus/')).body), '/phasellus/')
    })

    it('lists the contents of a subdirectory', async () => {
        const { body } = await get('/phasellus/')

        assert.deepEqual(parseLinks(body).map(link => link['data-name']), ['nested'])
    })

    it('includes the version and the inlined style and script', async () => {
        const { version } = require('../package.json')
        const { body } = await get('/')

        assert.ok(body.includes(`<meta name="version" content="${version}">`))
        assert.match(body, /<style>[^<]*--color-base00/)
        assert.match(body, /<script>[\s\S]*customElements\.define[\s\S]*<\/script>/)
    })

    it('does not override colors by default', async () => {
        const { body } = await get('/')

        assert.equal(body.match(/<style>/g).length, 1)
    })

    it('overrides colors with xslt_string_param', async () => {
        const { body } = await get('/themed/')

        assert.equal(body.match(/<style>/g).length, 2)
        assert.ok(body.includes(':root {--color-base00: #002635;--color-base07: #fafaf8;--color-base0D: #5dd7b9;--color-base0E: #9a70a4;}'))
    })

    it('falls back to the default title without a path param', async () => {
        assert.equal(getTitle((await get('/themed/')).body), 'superbindex')
    })
})
