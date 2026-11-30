import { gateModel } from '../components/assets/libraryGate';
import fs from 'node:fs';

let failed = 0;
const assert = (c: boolean, m: string) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); if (!c) failed++; };
const models = { 'char.saud': 1, 'char.nakhool': 2 };
assert(gateModel(models, new Set(), 'char.saud') === undefined, 'delivered but not approved -> game uses fallback');
assert(gateModel(models, new Set(), 'char.saud', true) === 1, 'review page sees delivered model before approval');
assert(gateModel(models, new Set(['char.saud']), 'char.saud') === 1, 'approved -> game uses model');
assert(gateModel(models, new Set(['oasis.palm-young']), 'oasis.palm-young') === undefined, 'approved but not delivered -> fallback');
assert(gateModel(models, new Set(['char.saud']), 'char.nakhool') === undefined, 'approval is per id');
const approved = JSON.parse(fs.readFileSync('assets/inventory/approved.json', 'utf8'));
assert(Array.isArray(approved), 'approved.json is a list');
const ids = new Set(JSON.parse(fs.readFileSync('assets/inventory/assets.json', 'utf8')).assets.map((a: { id: string }) => a.id));
assert(approved.every((id: string) => ids.has(id)), 'every approved id exists in the inventory');
console.log(`approved now: ${JSON.stringify(approved)}`);
if (failed) process.exit(1);
