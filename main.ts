import { ENTRY } from './src/entry.ts';
import { emitEntry } from './src/emit.ts';
import { validateEntry } from './src/validate.ts';

const target = emitEntry(validateEntry(ENTRY));
console.log(`Wrote ${target}`);