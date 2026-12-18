import {spawn} from 'node:child_process';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {setTimeout as sleep} from 'node:timers/promises';
import {connect,connections} from './cdp.mjs';
const binary=process.env.ORBITA_BROWSER||path.join(process.env['ProgramFiles(x86)']||'','Microsoft/Edge/Application/msedge.exe');
if(!existsSync(binary))throw Error('Set ORBITA_BROWSER to a Chromium executable');
const dir=await mkdtemp(path.join(os.tmpdir(),'orbita-brand-'));
const child=spawn(binary,['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run','--disable-background-networking','about:blank'],{stdio:'ignore'});
try{
 let port;for(let i=0;i<100&&!port;i++){try{port=(await readFile(path.join(dir,'DevToolsActivePort'),'utf8')).split(/\r?\n/)[0];}catch{await sleep(100);}}
 if(!port)throw Error('Browser unavailable');
 const targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 const page=await connect(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
 const symbol=await readFile('assets/orbita.icon/Assets/symbol.svg','utf8');
 const out='assets/images/orbita';await mkdir(out,{recursive:true});
 for(const [name,size,bg,scale,mono] of [['light-icon',1024,'#F7F6F8',1,false],['dark-icon',1024,'#242424',1,false],['foreground',1024,null,.9,false],['monochrome',1024,null,.9,true],['splash-icon',512,null,1.48,false],['favicon',64,'#F7F6F8',1,false]]){
  const source=mono?symbol.replaceAll('#7045E8','#FFFFFF').replaceAll('#EA9D29','#FFFFFF'):symbol;
  const expression=`(async()=>{const img=new Image();img.src=${JSON.stringify('data:image/svg+xml;base64,'+Buffer.from(source).toString('base64'))};await img.decode();const c=document.createElement('canvas');c.width=c.height=${size};const g=c.getContext('2d');const bg=${JSON.stringify(bg)};if(bg){g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);}const s=c.width*${scale};g.drawImage(img,(c.width-s)/2,(c.height-s)/2,s,s);return c.toDataURL('image/png').split(',')[1]})()`;
  const r=await page.send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails||!r.result.value)throw Error('Rasterization failed '+name);
  await writeFile(path.join(out,name+'.png'),Buffer.from(r.result.value,'base64'));
  console.log(name,size+'x'+size);
 }
 // Standalone scalable logo and preview files share the same authoritative symbol.
 await writeFile(path.join(out,'logo.svg'),symbol);
 for(const [name,bg] of [['light-icon','#F7F6F8'],['dark-icon','#242424']]){
  await writeFile(path.join(out,name+'.svg'),symbol.replace('fill="none">','fill="none">\n  <rect width="1188" height="1188" fill="'+bg+'"/>'));
 }
}finally{for(const s of connections)s.close();child.kill();await rm(dir,{recursive:true,force:true,maxRetries:4,retryDelay:200}).catch(()=>{});}
