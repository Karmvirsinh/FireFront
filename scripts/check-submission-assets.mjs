import {readdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {relative, resolve} from 'node:path';
const root=resolve('dist');
const files=(await readdir(root,{recursive:true,withFileTypes:true})).filter(entry=>entry.isFile())
  .map(entry=>relative(root,resolve(entry.parentPath,entry.name)).replaceAll('\\','/'));
const heights=files.filter(p=>p.endsWith('.u16'));
assert.equal(heights.length,10);
assert.ok(heights.every(p=>/^gaea-v(40|42)\//.test(p)));
assert.ok(!files.some(p=>/gaea-v39|gaea-v46|gaeaSandstone|terrain-authoring/.test(p)));
assert.ok(files.includes('index.html')&&files.includes('assignment-6/simulator/index.html'));
