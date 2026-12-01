import assert from 'node:assert/strict';
import fs from 'node:fs';
import {decodeLiveMesh} from '../src/features/poscan/live-asteroid.js';
const {data}=JSON.parse(fs.readFileSync(new URL('./poscan-sample.json',import.meta.url)));
const mesh=await decodeLiveMesh(data.minedObjectById,data.meshTopologyById);
assert.equal(mesh.vertices.length,2562);assert.equal(mesh.faces.length,5120);
assert.ok(mesh.vertices.every(p=>Math.hypot(...p)<=1.00000001));
await assert.rejects(()=>decodeLiveMesh(data.minedObjectById,{...data.meshTopologyById,id:'wrong'}));
console.log('Real fixture decoded: 2562 vertices, 5120 faces; mismatch rejected.');
