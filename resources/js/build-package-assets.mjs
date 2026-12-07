/**
 * Builds the compiled assets of a package into its `dist/` directory, ready to
 * be published in `public/vendor/<package>` and loaded by `package_asset()`.
 *
 * @internal Shared by the `build.mjs` of AXN packages. No backward
 * compatibility promise: a minor release of tool-kit may change the
 * declaration or the produced files, and packages then rebuild their `dist/`.
 *
 * One directory per theme (`dist/<theme>/`), each with a `manifest.json` that
 * gives the md5 fingerprint of each of its files. Everything is compiled in
 * memory first, then either written or, with `--check`, compared with `dist/`
 * without writing anything.
 *
 * Usage, from the `build.mjs` at the root of a package:
 *
 *     import * as esbuild from 'esbuild'
 *     import * as sass from 'sass'
 *     import { buildPackageAssets } from './vendor/axn/tool-kit-for-laravel/resources/js/build-package-assets.mjs'
 *
 *     await buildPackageAssets({
 *         root: import.meta.dirname,
 *         sass,
 *         esbuild,
 *         themes: {
 *             'sb-admin': {
 *                 'package.js': { scripts: ['node_modules/library/library.js', 'resources/assets/js/package.js'] },
 *                 'package.css': { sass: 'resources/assets/sass/package.scss' },
 *             },
 *         },
 *     })
 *
 * The package passes its own sass and esbuild: this module imports nothing but
 * Node built-in modules. Node resolves imports from the real path of a file, so
 * when tool-kit is symlinked into `vendor/` an import written here would look
 * for the package's dependencies next to tool-kit instead of the package. It
 * also leaves each package in control of the compiler versions its `dist/`
 * depends on.
 */

import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'

/**
 * @typedef {{ scripts: string[] } | { sass: string }} Output
 *   `scripts`: files concatenated in this order, then minified (paths relative
 *   to the package root). `sass`: a stylesheet compiled by Dart Sass.
 */

/**
 * @param {object} options
 * @param {string} options.root Absolute path of the package root.
 * @param {Record<string, Record<string, Output>>} options.themes Produced files,
 *   by theme directory under `dist/`.
 * @param {{ compile: Function }} [options.sass] Dart Sass, required by stylesheets.
 * @param {{ transform: Function }} [options.esbuild] esbuild, required by scripts.
 * @param {object} [options.sassOptions] Dart Sass options, merged over the defaults.
 * @param {boolean} [options.check] Compare with `dist/` instead of writing it.
 * @param {{ log: Function, error: Function }} [options.output]
 * @returns {Promise<{ files: string[], stale: string[] }>} produced files and,
 *   when checking, the differences found, as paths relative to the root
 */
export async function buildPackageAssets({
    root,
    themes,
    sass,
    esbuild,
    sassOptions = {},
    check = process.argv.includes('--check'),
    output = console,
}) {
    validate(themes, { sass, esbuild })

    const files = await compile({ root, themes, sass, esbuild, sassOptions })
    const produced = [...files.keys()].map((path) => relative(root, path))

    if (check) {
        const stale = compare(root, files)

        if (stale.length > 0) {
            output.error(`dist/ is out of date with its sources:\n\n  ${stale.join('\n  ')}\n\nRun: npm run build`)
            process.exitCode = 1
        } else {
            output.log('✅ dist/ is up to date with its sources')
        }

        return { files: produced, stale }
    }

    for (const [path, content] of files) {
        mkdirSync(dirname(path), { recursive: true })
        writeFileSync(path, content)
        output.log(`  ${relative(root, path)}  ${(Buffer.byteLength(content) / 1024).toFixed(1)} KB`)
    }

    output.log('\n✅ Build complete')

    return { files: produced, stale: [] }
}

/**
 * Lists the differences between the compiled files and `dist/`: produced files
 * missing or outdated, in declaration order, then files of `dist/` that nothing
 * produces any more, by path.
 *
 * @returns {string[]}
 */
function compare(root, files) {
    const stale = []

    for (const [path, content] of files) {
        if (!existsSync(path)) {
            stale.push(`missing  ${relative(root, path)}`)
        } else if (readFileSync(path, 'utf8') !== content) {
            stale.push(`outdated ${relative(root, path)}`)
        }
    }

    const extra = filesIn(resolve(root, 'dist'))
        .filter((path) => !files.has(path))
        .map((path) => relative(root, path))
        .sort()

    return [...stale, ...extra.map((path) => `extra    ${path}`)]
}

/**
 * Files in the directory, subdirectories included.
 *
 * @returns {string[]} absolute paths
 */
function filesIn(directory) {
    if (!existsSync(directory)) {
        return []
    }

    return readdirSync(directory, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => resolve(entry.parentPath, entry.name))
}

/**
 * Rejects an invalid declaration before anything is compiled or written.
 */
function validate(themes, { sass, esbuild }) {
    for (const [theme, outputs] of Object.entries(themes)) {
        for (const [name, declaration] of Object.entries(outputs)) {
            const hasScripts = 'scripts' in declaration
            const hasSass = 'sass' in declaration

            if (hasScripts === hasSass) {
                throw new Error(`Output "${theme}/${name}" must declare either "scripts" or "sass".`)
            }

            if (hasScripts && !esbuild) {
                throw new Error(`Output "${theme}/${name}" declares scripts, but no esbuild was given.`)
            }

            if (hasSass && !sass) {
                throw new Error(`Output "${theme}/${name}" declares a stylesheet, but no sass was given.`)
            }
        }
    }
}

/**
 * Compiles every file of `dist/`, manifests included, without writing anything.
 *
 * @returns {Promise<Map<string, string>>} content by absolute path
 */
async function compile({ root, themes, sass, esbuild, sassOptions }) {
    const files = new Map()

    for (const [theme, outputs] of Object.entries(themes)) {
        const manifest = {}

        for (const [name, declaration] of Object.entries(outputs)) {
            const content = declaration.scripts
                ? await buildScript(root, declaration.scripts, esbuild)
                : buildStylesheet(root, declaration.sass, sass, sassOptions)

            files.set(resolve(root, 'dist', theme, name), content)
            manifest[name] = createHash('md5').update(content).digest('hex')
        }

        files.set(resolve(root, 'dist', theme, 'manifest.json'), JSON.stringify(manifest, null, 4) + '\n')
    }

    return files
}

async function buildScript(root, scripts, esbuild) {
    // The semicolon guards the junction between a file that does not end with a
    // closed statement and the next one starting with a parenthesis.
    const source = scripts.map((file) => readFile(root, file)).join('\n;\n')

    // Without `format`, esbuild does not rename top-level identifiers: the
    // globals set by the concatenated libraries stay the ones the scripts expect.
    const result = await esbuild.transform(source, {
        loader: 'js',
        minify: true,
        legalComments: 'inline',
    })

    return result.code
}

function buildStylesheet(root, file, sass, sassOptions) {
    return sass.compile(resolve(root, file), {
        style: 'compressed',
        loadPaths: [resolve(root, 'node_modules')],
        ...sassOptions,
    }).css
}

function readFile(root, file) {
    return readFileSync(resolve(root, file), 'utf8')
}
