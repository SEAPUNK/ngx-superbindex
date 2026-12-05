# Contributing

## Requirements

* Node.js `v24+`

## Structure

```tree
.
├── client ......... source files (main.css, main.js, main.xslt)
├── public ......... build output
├── tests .......... test scripts
└── build.js ....... minifies the XSLT, CSS and JS and inlines the latter two into the template
```

## Setup

```bash
npm ci
```

## Build

```bash
npm run build
```

This writes `public/superbindex.xslt`. To rebuild on every change to `client/`:

```bash
npm run dev
```

You can point the `xslt_stylesheet` directive at `public/superbindex.xslt` and run `nginx -s reload` to see changes.

## Test

```bash
npm test
```

This builds the project and runs the tests in headless Chrome.
