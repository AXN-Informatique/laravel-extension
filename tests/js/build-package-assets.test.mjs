// Tests du module de build des assets des packages (resources/js/build-package-assets.mjs).
//
// Lancés par `node --test 'tests/js/*.test.mjs'`, et par la suite Pest via
// tests/Feature/BuildPackageAssetsTest.php. Le module reçoit sass et esbuild du
// package qui l'appelle : les tests lui passent des faux, qui enregistrent leurs
// appels, et travaillent dans un dossier temporaire.

import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, unlinkSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { afterEach, test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { buildPackageAssets } from '../../resources/js/build-package-assets.mjs'

const silent = { log() {}, error() {} }
const roots = []

afterEach(() => {
    for (const root of roots.splice(0)) {
        rmSync(root, { recursive: true, force: true })
    }
})

/**
 * Racine de package temporaire, avec les fichiers donnés.
 */
function makeRoot(files = {}) {
    const root = mkdtempSync(join(tmpdir(), 'tool-kit-build-'))
    roots.push(root)

    for (const [path, content] of Object.entries(files)) {
        mkdirSync(dirname(join(root, path)), { recursive: true })
        writeFileSync(join(root, path), content)
    }

    return root
}

function fakeSass(calls = []) {
    return {
        compile(path, options) {
            calls.push({ path, options })

            return { css: `/* ${basename(path)} ’ */` }
        },
    }
}

function fakeEsbuild(calls = []) {
    return {
        async transform(code, options) {
            calls.push({ code, options })

            return { code: `min(${code})` }
        },
    }
}

function md5(content) {
    return createHash('md5').update(content).digest('hex')
}

const SOURCES = {
    'src/one.js': 'one',
    'src/two.js': 'two',
    'src/b.scss': '',
    'src/c.scss': '',
}

const THEMES = {
    'admin/sb-admin': {
        'a.js': { scripts: ['src/one.js', 'src/two.js'] },
        'b.css': { sass: 'src/b.scss' },
    },
    'public/bootstrap-5': {
        'c.css': { sass: 'src/c.scss' },
    },
}

function build(root, options = {}) {
    return buildPackageAssets({
        root,
        themes: THEMES,
        sass: fakeSass(),
        esbuild: fakeEsbuild(),
        check: false,
        output: silent,
        ...options,
    })
}

test('écrit chaque sortie et le manifeste de chaque dossier de thème', async () => {
    const root = makeRoot(SOURCES)

    const result = await build(root)

    const dist = join(root, 'dist')
    assert.equal(readFileSync(join(dist, 'admin/sb-admin/a.js'), 'utf8'), 'min(one\n;\ntwo)')
    assert.equal(readFileSync(join(dist, 'admin/sb-admin/b.css'), 'utf8'), '/* b.scss ’ */')
    assert.equal(readFileSync(join(dist, 'public/bootstrap-5/c.css'), 'utf8'), '/* c.scss ’ */')
    assert.equal(
        readFileSync(join(dist, 'admin/sb-admin/manifest.json'), 'utf8'),
        `{\n    "a.js": "${md5('min(one\n;\ntwo)')}",\n    "b.css": "${md5('/* b.scss ’ */')}"\n}\n`,
    )
    assert.equal(
        readFileSync(join(dist, 'public/bootstrap-5/manifest.json'), 'utf8'),
        `{\n    "c.css": "${md5('/* c.scss ’ */')}"\n}\n`,
    )
    assert.deepEqual(result, {
        files: [
            'dist/admin/sb-admin/a.js',
            'dist/admin/sb-admin/b.css',
            'dist/admin/sb-admin/manifest.json',
            'dist/public/bootstrap-5/c.css',
            'dist/public/bootstrap-5/manifest.json',
        ],
        stale: [],
    })
})

test('prend pour empreinte le md5 des octets UTF-8 écrits', async () => {
    const root = makeRoot(SOURCES)

    await build(root)

    const file = join(root, 'dist/admin/sb-admin/b.css')
    const manifest = JSON.parse(readFileSync(join(root, 'dist/admin/sb-admin/manifest.json'), 'utf8'))
    assert.equal(manifest['b.css'], createHash('md5').update(readFileSync(file)).digest('hex'))
})

test('joint les scripts par un point-virgule et les minifie sans format', async () => {
    const root = makeRoot(SOURCES)
    const calls = []

    await build(root, { esbuild: fakeEsbuild(calls) })

    assert.equal(calls.length, 1)
    assert.equal(calls[0].code, 'one\n;\ntwo')
    assert.deepEqual(calls[0].options, { loader: 'js', minify: true, legalComments: 'inline' })
})

test('compile les feuilles compressées avec node_modules en chemin de chargement, options du package par-dessus', async () => {
    const root = makeRoot(SOURCES)
    const calls = []

    await build(root, { sass: fakeSass(calls), sassOptions: { quietDeps: true } })

    assert.equal(calls[0].path, join(root, 'src/b.scss'))
    assert.deepEqual(calls[0].options, {
        style: 'compressed',
        loadPaths: [join(root, 'node_modules')],
        quietDeps: true,
    })

    const overridden = []
    await build(root, { sass: fakeSass(overridden), sassOptions: { style: 'expanded' } })

    assert.equal(overridden[0].options.style, 'expanded')
})

test('refuse une sortie sans source, ou avec les deux, avant d’écrire quoi que ce soit', async () => {
    for (const invalid of [{}, { scripts: ['src/one.js'], sass: 'src/b.scss' }]) {
        const root = makeRoot(SOURCES)

        await assert.rejects(
            build(root, {
                themes: { 'admin/sb-admin': { 'a.js': { scripts: ['src/one.js'] }, 'x.js': invalid } },
            }),
            /must declare either "scripts" or "sass"/,
        )
        assert.equal(existsSync(join(root, 'dist')), false)
    }
})

test('refuse des scripts sans esbuild et une feuille sans sass', async () => {
    const root = makeRoot(SOURCES)

    await assert.rejects(build(root, { esbuild: undefined }), /no esbuild/)
    await assert.rejects(build(root, { sass: undefined }), /no sass/)
    assert.equal(existsSync(join(root, 'dist')), false)
})

test('se charge hors de tout node_modules, comme sous un lien symbolique', async () => {
    // Copié seul dans un dossier temporaire, le module ne trouve aucune
    // dépendance installée : son import échoue s'il en demande une.
    const isolated = makeRoot()
    const copy = join(isolated, 'build-package-assets.mjs')
    copyFileSync(fileURLToPath(new URL('../../resources/js/build-package-assets.mjs', import.meta.url)), copy)

    const module = await import(pathToFileURL(copy).href)

    assert.equal(typeof module.buildPackageAssets, 'function')
})

test('valide un dist à jour sans rien écrire', async () => {
    const root = makeRoot(SOURCES)
    const { files } = await build(root)
    const past = new Date('2020-01-01T00:00:00Z')
    for (const file of files) {
        utimesSync(join(root, file), past, past)
    }

    const result = await build(root, { check: true })

    assert.deepEqual(result.stale, [])
    assert.notEqual(process.exitCode, 1)
    for (const file of files) {
        assert.equal(statSync(join(root, file)).mtimeMs, past.getTime())
    }
})

test('nomme les fichiers manquants, périmés et en trop, sans rien écrire', async () => {
    const root = makeRoot(SOURCES)
    await build(root)
    const dist = join(root, 'dist')
    unlinkSync(join(dist, 'admin/sb-admin/b.css'))
    writeFileSync(join(dist, 'admin/sb-admin/a.js'), 'changed')
    writeFileSync(join(dist, 'admin/sb-admin/old.js'), 'old')
    mkdirSync(join(dist, 'public/bootstrap-5/deep'))
    writeFileSync(join(dist, 'public/bootstrap-5/deep/x.css'), 'x')

    const result = await build(root, { check: true })
    const exitCode = process.exitCode
    process.exitCode = 0

    assert.deepEqual(result.stale, [
        'outdated dist/admin/sb-admin/a.js',
        'missing  dist/admin/sb-admin/b.css',
        'extra    dist/admin/sb-admin/old.js',
        'extra    dist/public/bootstrap-5/deep/x.css',
    ])
    assert.equal(readFileSync(join(dist, 'admin/sb-admin/a.js'), 'utf8'), 'changed')
    assert.equal(existsSync(join(dist, 'admin/sb-admin/b.css')), false)
    assert.equal(exitCode, 1)
})

test('signale tout comme manquant quand dist n’existe pas encore', async () => {
    const root = makeRoot(SOURCES)

    const result = await build(root, { check: true })
    process.exitCode = 0

    assert.equal(result.stale.length, 5)
    assert.ok(result.stale.every((line) => line.startsWith('missing  ')))
    assert.equal(existsSync(join(root, 'dist')), false)
})

test('lit --check dans les arguments du processus par défaut', async () => {
    const root = makeRoot(SOURCES)
    process.argv.push('--check')

    try {
        await buildPackageAssets({ root, themes: THEMES, sass: fakeSass(), esbuild: fakeEsbuild(), output: silent })
    } finally {
        process.argv.pop()
        process.exitCode = 0
    }

    assert.equal(existsSync(join(root, 'dist')), false)
})
