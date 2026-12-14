// Import only where authored model assets are needed: campaign scenes are procedural.
import {LoadingManager} from "three";
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import basisScript from 'three/examples/jsm/libs/basis/basis_transcoder.js?url';
import basisWasm from 'three/examples/jsm/libs/basis/basis_transcoder.wasm?url';
import type {WebGLRenderer} from 'three';

export function makeModelLoader(renderer: WebGLRenderer) {
 // Three resolves a transcoder directory plus fixed filenames; Vite hashes the
 // two files independently. Route those two requests to their emitted URLs.
 const manager = new LoadingManager();
 const loader = new GLTFLoader(manager);
 manager.setURLModifier(url => {
  if(url.endsWith('/basis_transcoder.js')) return basisScript;
  if(url.endsWith('/basis_transcoder.wasm')) return basisWasm;
  return url;
 });
 const ktx = new KTX2Loader(manager).setTranscoderPath('./basis/').detectSupport(renderer);
 loader.setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx);
 return {loader, dispose:()=>ktx.dispose()};
}
