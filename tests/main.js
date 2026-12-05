const assert = require('node:assert/strict')
const path = require('node:path')
const { after, before, beforeEach, describe, it } = require('node:test')
const puppeteer = require('puppeteer')
const { getActiveElementText, getExpectedList, getResultList } = require('./helper')

describe('ngx-superbindex', () => {
    let browser
    let page

    before(async () => {
        browser = await puppeteer.launch({
            args: [
                '--allow-file-access-from-files',
                '--disable-setuid-sandbox',
                '--no-sandbox',
            ],
            headless: true,
        })

        page = await browser.newPage()
    })

    beforeEach(async () => {
        const fixture = path.join(__dirname, 'fixture.xml')
        await page.goto(`file://${fixture}`)
    })

    after(async () => {
        await browser.close()
    })

    describe('search as you type', () => {
        it('p, h, escape', async () => {
            await page.keyboard.press('p')
            const expectedListA = getExpectedList()
            expectedListA[0].highlighted = true
            expectedListA[5].highlighted = true
            assert.deepEqual(await getResultList(page), expectedListA, 'after pressing p')

            await page.keyboard.press('h')
            const expectedListB = getExpectedList()
            expectedListB[0].highlighted = true
            assert.deepEqual(await getResultList(page), expectedListB, 'after pressing h')

            await page.keyboard.press('Escape')
            assert.deepEqual(await getResultList(page), getExpectedList(), 'after pressing escape')
        })

        it('s, e, d, x', async () => {
            await page.keyboard.type('sed')
            const expectedListA = getExpectedList()
            expectedListA[3].highlighted = true
            assert.deepEqual(await getResultList(page), expectedListA, 'after typing sed')

            await page.keyboard.press('x')
            assert.deepEqual(await getResultList(page), getExpectedList(), 'after pressing x')
        })
    })

    describe('tab focus', () => {
        it('p, e, escape', async () => {
            const expectedList = getExpectedList()

            await page.keyboard.press('p')
            assert.equal(await getActiveElementText(page), expectedList[0].name, 'after pressing p')

            await page.keyboard.press('e')
            assert.equal(await getActiveElementText(page), expectedList[5].name, 'after pressing e')

            await page.keyboard.press('Escape')
            assert.equal(await getActiveElementText(page), expectedList[5].name, 'after pressing escape')
        })

        it('s, e, d, x', async () => {
            const expectedList = getExpectedList()

            await page.keyboard.type('sed')
            assert.equal(await getActiveElementText(page), expectedList[3].name, 'after typing sed')

            await page.keyboard.press('x')
            assert.equal(await getActiveElementText(page), expectedList[3].name, 'after pressing x')
        })
    })
})
