import assert from 'node:assert/strict';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import draco from 'draco3dgltf';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco.createDecoderModule()});
let vertices=0;
for(const id of ['heart','lungs']){
 const doc=await io.read(new URL(`../site-source/dist/models/body/${id}.glb`,import.meta.url).pathname);
 for(const mesh of doc.getRoot().listMeshes())for(const primitive of mesh.listPrimitives()){
  const pos=primitive.getAttribute('POSITION');assert(pos.getCount()>0);assert(pos.getArray().every(Number.isFinite));
  const indices=primitive.getIndices();if(indices)assert(indices.getArray().every(i=>i>=0&&i<pos.getCount()));vertices+=pos.getCount();
 }
}
console.log(`PASS: existing heart/lung GLBs decode; ${vertices} finite vertices and valid indices (rendering not covered)`);
