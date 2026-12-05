import fuzzysort from 'fuzzysort'

const CustomElement = ParentClass => class CustomElement extends ParentClass {
    static define() {
        customElements.define(this.tagName, this, {
            extends: this.tagType
        })
    }

    connectedCallback() {
        if (this.isConnected && this.mount instanceof Function) {
            this.mount()
        }
    }

    getCustomElement(customElement) {
        return this.querySelector(`[is="${customElement.tagName}"]`)
    }
}

class AssetLink extends CustomElement(HTMLAnchorElement) {
    static tagName = 'asset-link'
    static tagType = 'a'

    highlighted = false

    highlight(result) {
        this.highlighted = result !== undefined

        if (this.highlighted) {
            this.replaceChildren(...result.highlight(match => {
                const mark = document.createElement('mark')

                mark.className = 'asset-mark'
                mark.textContent = match

                return mark
            }))
        } else {
            this.textContent = this.name
        }

        this.classList.toggle('asset-link--highlighted', this.highlighted)
    }

    get name() {
        return this.dataset.name
    }

    get type() {
        if (this.classList.contains('asset-link--directory')) {
            return 'directory'
        }

        if (this.classList.contains('asset-link--file')) {
            return 'file'
        }

        return ''
    }
}

class AssetItem extends CustomElement(HTMLLIElement) {
    static tagName = 'asset-item'
    static tagType = 'li'

    link = this.getCustomElement(AssetLink)

    highlight(query, result) {
        this.link.highlight(result)

        const filtered = query === '' || this.link.highlighted

        this.ariaHidden = filtered ? null : true
        this.classList.toggle('asset-item--filtered', !filtered)
    }

    get highlighted() {
        return this.link.highlighted
    }

    focus() {
        this.link.focus()
    }
}

class AssetList extends CustomElement(HTMLOListElement) {
    static tagName = 'asset-list'
    static tagType = 'ol'

    query = ''
    keystroke = this.keystroke.bind(this)

    highlight(key) {
        if (key === '') {
            this.query = ''
        } else {
            this.query += key.toLocaleLowerCase()
        }

        const assetItems = [...this.children]

        const results = this.query === '' ? [] : fuzzysort.go(this.query, assetItems, {
            key: assetItem => assetItem.link.name,
            limit: 0,
            threshold: 0,
        })

        const bestResult = results[0]
        const bestAssetItem = bestResult?.obj

        for (const assetItem of assetItems) {
            assetItem.highlight(this.query, assetItem === bestAssetItem ? bestResult : undefined)
        }

        if (bestAssetItem === undefined) {
            if (this.query !== '') {
                this.highlight('')
            }

            return
        }

        bestAssetItem.focus()
        bestAssetItem.scrollIntoView({
            behavior: 'smooth',
            block: 'nearest'
        })
    }

    mount() {
        document.body.addEventListener('keydown', this.keystroke)
    }

    keystroke(event) {
        const { altKey, ctrlKey, isComposing, key, metaKey, repeat } = event

        if (altKey || ctrlKey || isComposing || metaKey) {
            return
        }

        if (key.length === 1 && this.query !== '') {
            event.preventDefault()
        }

        if (repeat) {
            return
        }

        if (key === 'Escape') {
            this.highlight('')

            return
        }

        const notGrapheme = key.length !== 1

        if (notGrapheme) {
            return
        }

        this.highlight(key)
    }
}

const sortKeys = {
    modified: item => item.dataset.modified,
    name: item => item.querySelector('a').dataset.name,
}

const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0

function sort(list, key, direction) {
    const sign = direction === 'descending' ? -1 : 1
    const getValue = sortKeys[key]

    const items = [...list.children].sort((a, b) => {
        const groups = compare(
            a.classList.contains('asset-item--file'),
            b.classList.contains('asset-item--file'),
        )

        if (groups !== 0) {
            return groups
        }

        const valueA = getValue(a)
        const valueB = getValue(b)

        const result = key === 'name'
            ? valueA.localeCompare(valueB, undefined, { numeric: true, sensitivity: 'base' })
            : compare(valueA, valueB)

        return result * sign
    })

    list.append(...items)
}

function mountSortButtons() {
    const list = document.querySelector('.asset-list')
    const buttons = document.querySelectorAll('.asset-sort')

    for (const button of buttons) {
        button.addEventListener('click', () => {
            const active = button.classList.contains('asset-sort--active')
            const flipped = button.dataset.sortDirection === 'ascending' ? 'descending' : 'ascending'
            const direction = active ? flipped : button.dataset.sortKey === 'modified' ? 'descending' : 'ascending'

            for (const other of buttons) {
                other.classList.remove('asset-sort--active')
                delete other.dataset.sortDirection
            }

            button.classList.add('asset-sort--active')
            button.dataset.sortDirection = direction

            sort(list, button.dataset.sortKey, direction)
        })
    }
}

document.addEventListener('DOMContentLoaded', () => {
    AssetLink.define()
    AssetItem.define()
    AssetList.define()
    mountSortButtons()
})
