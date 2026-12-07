import {mkdir, readdir, readFile, rm, writeFile} from 'node:fs/promises';
import {dirname, join, relative} from 'node:path';
import {transform} from '@swc/core';

const source = 'src/main/resources';
const output = 'build/typescript';

// XP loads modules by resource path. Compile each file separately and retain
// absolute /lib/... imports for the XP module loader. ES5 also supports Nashorn.
await rm(output, {recursive: true, force: true});
for (const entry of await readdir(source, {recursive: true, withFileTypes: true})) {
    if (!entry.isFile() || !entry.name.endsWith('.ts') || entry.name.endsWith('.d.ts')) continue;
    const filename = join(entry.parentPath, entry.name);
    const destination = join(output, relative(source, filename).replace(/\.ts$/, '.js'));
    const result = await transform(await readFile(filename, 'utf8'), {
        filename,
        jsc: {parser: {syntax: 'typescript'}, target: 'es5'},
        module: {type: 'commonjs'},
        sourceMaps: false,
    });
    await mkdir(dirname(destination), {recursive: true});
    await writeFile(destination, result.code);
}
