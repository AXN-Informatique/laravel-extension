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
 *             'editor': {
 *                 'editor.js': { bundle: 'resources/js/index.js', esbuildOptions: { format: 'iife', globalName: 'Editor' } },
 *                 'editor.css': { bundle: 'resources/css/editor.css' },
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
 * @typedef {{ scripts: string[] } | { sass: string } | { bundle: string, esbuildOptions?: object }} Output
 *   `scripts`: files concatenated in this order, then minified (paths relative
 *   to the package root). `sass`: a stylesheet compiled by Dart Sass.
 *   `bundle`: an entry point (script or stylesheet) bundled by esbuild with its
 *   imports, `esbuildOptions` merged over the defaults; it must produce exactly
 *   one file.
 */

/**
 * @param {object} options
 * @param {string} options.root Absolute path of the package root.
 * @param {Record<string, Record<string, Output>>} options.themes Produced files,
 *   by theme directory under `dist/`.
 * @param {{ compile: Function }} [options.sass] Dart Sass, required by stylesheets.
 * @param {{ transform: Function, build: Function }} [options.esbuild] esbuild,
 *   required by scripts (`transform`) and bundles (`build`).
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
            validateOutput(`${theme}/${name}`, declaration, { sass, esbuild })
        }
    }
}

function validateOutput(output, declaration, { sass, esbuild }) {
    const hasScripts = 'scripts' in declaration
    const hasSass = 'sass' in declaration
    const hasBundle = 'bundle' in declaration

    if (hasScripts + hasSass + hasBundle !== 1) {
        throw new Error(`Output "${output}" must declare exactly one of "scripts", "sass" or "bundle".`)
    }

    if (hasScripts && !(Array.isArray(declaration.scripts) && declaration.scripts.length > 0 && declaration.scripts.every(isPath))) {
        throw new Error(`Output "${output}" must give a non-empty list of paths in "scripts".`)
    }

    for (const key of ['sass', 'bundle']) {
        if (key in declaration && !isPath(declaration[key])) {
            throw new Error(`Output "${output}" must give a non-empty path in "${key}".`)
        }
    }

    if ('esbuildOptions' in declaration) {
        validateEsbuildOptions(output, declaration.esbuildOptions, hasBundle)
    }

    if (hasScripts && typeof esbuild?.transform !== 'function') {
        throw new Error(`Output "${output}" declares scripts, but no esbuild with transform() was given.`)
    }

    if (hasSass && typeof sass?.compile !== 'function') {
        throw new Error(`Output "${output}" declares a stylesheet, but no sass with compile() was given.`)
    }

    if (hasBundle && typeof esbuild?.build !== 'function') {
        throw new Error(`Output "${output}" declares a bundle, but no esbuild with build() was given.`)
    }
}

function validateEsbuildOptions(output, options, hasBundle) {
    if (!hasBundle) {
        throw new Error(`Output "${output}" declares esbuildOptions, which only apply to a bundle.`)
    }

    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
        throw new Error(`Output "${output}": "esbuildOptions" must be an object.`)
    }

    // esbuild would embed the map, sources included, in the only output file.
    if (options.sourcemap !== undefined && options.sourcemap !== false) {
        throw new Error(`Output "${output}" asks for a source map: dist/ files are published as they are, without source maps.`)
    }
}

function isPath(value) {
    return typeof value === 'string' && value !== ''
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
            const content = await buildOutput(`${theme}/${name}`, declaration, { root, sass, esbuild, sassOptions })

            files.set(resolve(root, 'dist', theme, name), content)
            manifest[name] = createHash('md5').update(content).digest('hex')
        }

        files.set(resolve(root, 'dist', theme, 'manifest.json'), JSON.stringify(manifest, null, 4) + '\n')
    }

    return files
}

async function buildOutput(output, declaration, { root, sass, esbuild, sassOptions }) {
    if ('scripts' in declaration) {
        return buildScript(root, declaration.scripts, esbuild)
    }

    if ('sass' in declaration) {
        return buildStylesheet(root, declaration.sass, sass, sassOptions)
    }

    return buildBundle(output, root, declaration, esbuild)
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

/**
 * Bundles an entry point with its imports. The package options come over the
 * defaults; bundling, the entry, the working directory and the in-memory
 * output are imposed. An error from esbuild, one returned by a plugin
 * included, is not caught: nothing is written.
 */
async function buildBundle(output, root, { bundle, esbuildOptions = {} }, esbuild) {
    const result = await esbuild.build({
        minify: true,
        logLevel: 'warning',
        ...esbuildOptions,
        bundle: true,
        entryPoints: [resolve(root, bundle)],
        absWorkingDir: root,
        write: false,
    })

    // A plugin can still change the options it receives (`initialOptions`).
    if (!Array.isArray(result.outputFiles)) {
        throw new Error(`Output "${output}" got no output files from esbuild: a plugin must not change "write", which the module sets to false.`)
    }

    if (result.outputFiles.length !== 1) {
        throw new Error(`Output "${output}" produced ${result.outputFiles.length} files: a bundle must produce exactly one.`)
    }

    return result.outputFiles[0].text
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
