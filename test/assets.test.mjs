import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Document,NodeIO} from '@gltf-transform/core';
import {getBounds} from '@gltf-transform/functions';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';
import sharp from 'sharp';
import {processAssets} from '../scripts/pipeline-assets.mjs';

async function fixture(t) {
 const tmp=await mkdtemp(join(tmpdir(),'wilder-assets-'));
 t.after(()=>rm(tmp,{recursive:true,force:true}));
 const input=join(tmp,'input'),output=join(tmp,'output');
 await mkdir(input);
 return {input,output};
}

test('asset build writes lossless WebP and readable compressed GLB',async t=>{
 const {input,output}=await fixture(t);
 const colors=Buffer.from([255,100,51,255,25,77,150,255]);
 await sharp(colors,{raw:{width:2,height:1,channels:4}}).png().toFile(join(input,'sample.png'));
 const doc=new Document(),buffer=doc.createBuffer();
 const pos=doc.createAccessor().setType('VEC3').setArray(new Float32Array([0,0,0,1,0,0,0,1,0])).setBuffer(buffer);
 const n=doc.createNode().setMesh(doc.createMesh().addPrimitive(doc.createPrimitive().setAttribute('POSITION',pos)));
 doc.createScene().addChild(n);
 await new NodeIO().write(join(input,'triangle.glb'),doc);
 const manifest=await processAssets(input,output);
 assert.equal(manifest['sample.png'].path,'sample.webp');
 assert.equal(manifest['triangle.glb'].path,'triangle.glb');
 assert.deepEqual(await sharp(join(output,'sample.webp')).ensureAlpha().raw().toBuffer(),colors);
 await MeshoptDecoder.ready;
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
 const result=await io.read(join(output,'triangle.glb'));
 const {min,max}=getBounds(result.getRoot().listScenes()[0]);
 for(const [actual,expected] of [...min,...max].map((n,i)=>[n,[0,0,0,1,1,0][i]]))assert.ok(Math.abs(actual-expected)<.0001);
 const outputBytes=await readFile(join(output,'triangle.glb'));
 assert.match(outputBytes.toString('utf8'),/EXT_meshopt_compression/);
});

test('GLTF references cannot read files outside their model directory',async t=>{
 const {input,output}=await fixture(t);
 await writeFile(join(input,'outside.gltf'), JSON.stringify({asset:{version:'2.0'},buffers:[{uri:'../outside.bin',byteLength:4}]}));
 await assert.rejects(processAssets(input,output), /must be relative and local/);
});
