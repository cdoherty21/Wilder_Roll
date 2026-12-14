// Build authored assets only. The procedural game needs no runtime downloads.
import {mkdir,readdir,readFile,realpath,rm,stat,writeFile} from 'node:fs/promises';
import {dirname,extname,join,relative,resolve,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

async function collect(path) {
 const entries=await readdir(path,{withFileTypes:true});
 const files=[];
 for(const e of entries.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
  if(e.name.startsWith('.'))continue;
  const p=join(path,e.name);
  if(e.isDirectory())files.push(...await collect(p));else if(e.isFile())files.push(p);
 }
 return files;
}

export async function processAssets(input,output){
 const files=await collect(input);
 await rm(output,{recursive:true,force:true});
 await mkdir(output,{recursive:true});
 const manifest={},targets=new Set();
 let io, transforms;
 async function emit(file,dest){
  const target=join(output,dest),key=relative(input,file).split(sep).join('/');
  if(targets.has(dest.toLowerCase()))throw new Error('Asset output collision: '+dest);
  targets.add(dest.toLowerCase());
  await mkdir(dirname(target),{recursive:true});
  return {target,record:async()=>{manifest[key]={path:dest.split(sep).join('/'),bytes:(await stat(target)).size};}};
 }
 for(const file of files){
  const name=relative(input,file),ext=extname(name).toLowerCase();
  if(ext==='.glb'||ext==='.gltf'){
   if(!io){
    const [{NodeIO},{ALL_EXTENSIONS},fns,{MeshoptEncoder,MeshoptDecoder}]=await Promise.all([
     import('@gltf-transform/core'),import('@gltf-transform/extensions'),import('@gltf-transform/functions'),import('meshoptimizer')
    ]);
    await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready]);
    io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
     'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder
    });
    transforms={...fns,MeshoptEncoder};
   }
   // External GLTF dependencies must live in the model directory tree.
   const bytes=await readFile(file);
   if(ext==='.glb'&&(bytes.length<20||bytes.toString('ascii',0,4)!=='glTF'||bytes.toString('ascii',16,20)!=='JSON'||bytes.readUInt32LE(12)>bytes.length-20))throw new Error('Invalid GLB header: '+name);
   const json=JSON.parse(ext==='.glb'?bytes.toString('utf8',20,20+bytes.readUInt32LE(12)):bytes.toString('utf8'));
   const folder=await realpath(dirname(file));
   for(const uri of [...(json.buffers||[]),...(json.images||[])].map(r=>r.uri).filter(Boolean)){
    if(uri.startsWith('data:'))continue;
    if(!/^[A-Za-z0-9_ .\/-]+$/.test(uri)||uri.startsWith('/')||uri.split('/').includes('..'))throw new Error('Asset reference must be relative and local: '+uri);
    const actual=await realpath(resolve(folder,uri));
    if(!actual.startsWith(folder+sep))throw new Error('Asset reference leaves the model directory: '+uri);
   }
   const doc=await io.read(file),{target,record}=await emit(file,name.slice(0,-ext.length)+'.glb');
   await doc.transform(transforms.dedup(),transforms.prune(),transforms.meshopt({encoder:transforms.MeshoptEncoder,level:'medium'}));
   await io.write(target,doc);
   await record();
  } else if(/\.(png|jpe?g)$/i.test(name)){
   if(/\.ktx2\.(png|jpe?g)$/i.test(name)){
    const dest=name.replace(/\.ktx2\.(png|jpe?g)$/i,'.ktx2'),{target,record}=await emit(file,dest);
    const linear=/\.linear\.ktx2\./i.test(name);
    try{
     await promisify(execFile)(process.env.TOKTX_PATH||'toktx',['--t2','--encode','uastc','--genmipmap','--assign_oetf',linear?'linear':'srgb',target,file],{timeout:120000});
    }catch(e){throw new Error('KTX2 conversion failed for '+name+'. Install KTX-Software toktx or set TOKTX_PATH.',{cause:e});}
    await record();
   }else{
    const {default:sharp}=await import('sharp');
    const {target,record}=await emit(file,name.slice(0,-ext.length)+'.webp');
    await sharp(file,{animated:true}).webp({lossless:true}).toFile(target);
    await record();
   }
  }
 }
 await writeFile(join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 return manifest;
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const root=fileURLToPath(new URL('..',import.meta.url));
 const manifest=await processAssets(join(root,'assets/raw'),join(root,'src/public/media'));
 console.log('Prepared '+Object.keys(manifest).length+' authored assets');
}
