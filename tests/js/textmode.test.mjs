// `\text{...}` must be parsed in TeX text mode. MathJax only does that with the
// `textmacros` extension: without it `\text{bytes\_per\_elem}` renders a literal
// backslash followed by an underscore.
//
// The processor is the only place that configures MathJax, so the first test
// checks its source and the second renders with the same extension list to pin
// the expected glyph output.

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '../..');
const source = readFileSync(path.join(root, 'mdmath-js/src/processor.js'), 'utf8');
const mathjaxEntry = path.join(root, 'mdmath-js/node_modules/mathjax/es5/node-main.js');
const skip = existsSync(mathjaxEntry) ? false : 'mdmath-js/node_modules is missing (run :MdMath build)';

test('processor enables the MathJax textmacros extension', () => {
    assert.match(source, /'\[tex\]\/textmacros'/, 'textmacros is in loader.load');
    assert.match(source, /packages:\s*\{\s*'\[\+\]':\s*\['textmacros'\]/,
        'textmacros is in tex.packages');
});

test('escaped underscore in \\text renders without a backslash glyph', { skip }, async () => {
    const { default: mathjax } = await import(pathToFileURL(mathjaxEntry).href);
    const MJ = await mathjax.init({
        loader: { load: ['input/tex', '[tex]/textmacros', 'output/svg'] },
        tex: { packages: { '[+]': ['textmacros'] } },
    });

    const svg = MJ.startup.adaptor.innerHTML(
        await MJ.tex2svgPromise('\\text{bytes\\_per\\_elem}'));

    assert.match(svg, /N-5F/, 'underscore glyph is present');
    assert.doesNotMatch(svg, /N-5C/, 'backslash glyph is not rendered');
});
