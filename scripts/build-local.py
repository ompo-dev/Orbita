"""Build the offline iPhone demo on Windows with the user's pinned, unsigned Expo runtime."""
import argparse
import copy
import hashlib
import json
import os
from pathlib import Path
import plistlib
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
BASE_HASH = 'b89f6de98e9085e6138673df631b98fda0b1d31c43f2758b16d1b1e134efa1e7'
ENTRY = 'node_modules/expo-router/entry.js'
SRC = 'Payload/TNDev.app/'
DST = 'Payload/Orbita.app/'
APP = json.loads(Path('app.json').read_bytes())['expo']
OUT = ROOT / '.output'
OUT.mkdir(exist_ok=True)
os.environ.update(CI='1', EXPO_NO_TELEMETRY='1', NODE_ENV='production', CONFIGURATION='Release')

def require(condition, message):
    if not condition:
        raise RuntimeError(message)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def snapshot():
    files = [Path(n) for n in ('app.json','package.json','package-lock.json','metro.config.js','tsconfig.json')]
    for folder in ('src','assets','scripts'):
        files.extend(f for f in Path(folder).rglob('*') if f.is_file() and '__pycache__' not in str(f))
    dig = hashlib.sha256()
    for f in sorted(files):
        dig.update(f.as_posix().encode())
        dig.update(bytes.fromhex(sha(f.read_bytes())))
    return dig.hexdigest()

def validate_runtime(tndev,base):
    require(sha(base.read_bytes()) == BASE_HASH,'Unexpected native base. Use original build 20.')
    old=json.loads(subprocess.check_output(['git','-C',str(tndev),'show','762ffb8:package-lock.json']))['packages']
    lock=json.loads(Path('package-lock.json').read_bytes())['packages']
    for module in list(lock['']['dependencies'])+['hermes-compiler']:
        key='node_modules/'+module
        installed=json.loads(Path(key,'package.json').read_bytes())
        require(old[key]['version']==lock[key]['version']==installed['version'],'Incompatible '+module)
    require(APP['extra']['mock'] and not APP['updates']['enabled'],'Offline mock required')
    require(APP['ios']['bundleIdentifier']=='app.ompodev.orbita','Wrong bundle identifier')

def prepare(folder):
    subprocess.run(['node','scripts/brand.mjs'],check=True)
    stamp=snapshot()
    subprocess.run(['node','node_modules/typescript/bin/tsc','--noEmit'],check=True)
    subprocess.run(['node','--test','tests/domain.test.mjs'],check=True)
    subprocess.run(['node','node_modules/expo/bin/cli','export:embed','--platform','ios','--dev','false','--bytecode','--entry-file',ENTRY,'--bundle-output',str(folder/'main.jsbundle'),'--assets-dest',str(folder),'--max-workers','3'],check=True)
    script="require('expo-updates/utils/build/createManifestForBuildAsync').createManifestForBuildAsync('ios',process.cwd(),process.argv[1],process.argv[2]).catch(e=>{console.error(e);process.exitCode=1})"
    subprocess.run(['node','-e',script,str(folder),ENTRY],check=True)
    require(stamp==snapshot(),'Source changed while building')
    return stamp

def plist(blob):
    return plistlib.dumps(blob,fmt=plistlib.FMT_BINARY)

def payload(src,folder):
    orig=plistlib.loads(src.read(SRC+'Info.plist'))
    require(orig['CFBundleVersion']=='20' and orig['CFBundleShortVersionString']=='0.4.2','Unexpected base version')
    bundle=(folder/'main.jsbundle').read_bytes()
    old=src.read(SRC+'main.jsbundle')
    require(bundle[:8].hex()=='c61fbc03c103191f' and bundle[:12]==old[:12] and bundle!=old,'Hermes mismatch')
    raw=(folder/'app.manifest').read_bytes()
    manifest=json.loads(raw)
    require(len(manifest['assets'])>0,'Empty asset manifest')
    res={'main.jsbundle':bundle}
    unique={}
    for entry in manifest['assets']:
        name=entry['nsBundleDir']+'/'+entry['nsBundleFilename']+'.'+entry['type']
        require(name.startswith('assets/') and '..' not in name,'Invalid asset path '+name)
        data=(folder/name).read_bytes()
        require(data,'Empty asset '+name)
        # Expo Router ships both name.png and name@1x.png. Metro's embed uses the
        # explicit @1x variant, but its manifest hashes the implicit one twice.
        digest=hashlib.md5(data,usedforsecurity=False).hexdigest()
        if digest!=entry['packagerHash'] and entry['scale']==1 and entry['name'] in ('clear-icon','close-icon'):
            file=Path('node_modules/expo-router/assets/react-navigation/elements')/(entry['name']+'.png')
            require(hashlib.md5(file.read_bytes(),usedforsecurity=False).hexdigest()==entry['packagerHash'],'Unexpected default icon')
            require(file.with_name(file.stem+'@1x.png').read_bytes()==data,'Unexpected explicit 1x icon')
            entry['packagerHash']=digest
        require(digest==entry['packagerHash'],'Metro hash mismatch '+name)
        require(name not in res or res[name]==data,'Conflicting variants '+name)
        res[name]=data
        unique[name]=entry
    manifest['assets']=list(unique.values())
    res['EXUpdates.bundle/app.manifest']=json.dumps(manifest,separators=(',',':')).encode()
    for path in Path('assets').iterdir():
        if path.is_file():
            require(sha(path.read_bytes()) in {sha(b) for b in res.values()},'Missing app asset '+path.name)
    for key in list(orig):
        if key.endswith('UsageDescription') or key in ['UIBackgroundModes','CFBundleIcons~ipad','UISupportedInterfaceOrientations~ipad']:
            del orig[key]
    appid=APP['ios']['bundleIdentifier']
    orig.update(CFBundleName='Orbita',CFBundleExecutable='Orbita',CFBundleDisplayName='Órbita',CFBundleIdentifier=appid,
                CFBundleShortVersionString=APP['version'],CFBundleVersion=APP['ios']['buildNumber'],
                CFBundleURLTypes=[{'CFBundleURLSchemes':['orbita',appid]}],NSUserActivityTypes=[appid+'.expo.index_route'],
                UIDeviceFamily=[1],UISupportedInterfaceOrientations=['UIInterfaceOrientationPortrait'],
                CFBundleIcons={'CFBundlePrimaryIcon':{'CFBundleIconFiles':['OrbitaIcon60x60']}},
                CFBundleIconFiles=['OrbitaIcon60x60'],ITSAppUsesNonExemptEncryption=False)
    res['Info.plist']=plist(orig)
    # No OTA URL, credentials or TNDev runtime endpoint are inherited by this application.
    res['Expo.plist']=plist({'EXUpdatesEnabled':False,'EXUpdatesCheckOnLaunch':'NEVER','EXUpdatesLaunchWaitMs':0,'EXUpdatesRuntimeVersion':APP['version']})
    config={k:v for k,v in APP.items() if k not in ['plugins','web']}
    config.update(sdkVersion='57.0.0',platforms=['ios'])
    res['EXConstants.bundle/app.config']=json.dumps(config,ensure_ascii=False,separators=(',',':')).encode()
    for scale in (2,3):
        for dest,w in [('OrbitaIcon60x60',60),('SplashScreenLogo',120)]:
            res[dest+'@'+str(scale)+'x.png']=Path('.cache','icon'+str(w*scale)+'.png').read_bytes()
    return res,sum(k.startswith('assets/') for k in res)

def pack(base,folder,stamp):
    target=OUT/('Orbita-'+APP['version']+'-mock-unsigned.ipa')
    native={}
    with tempfile.TemporaryDirectory(dir=OUT) as tempdir:
        temp=Path(tempdir)/target.name
        with zipfile.ZipFile(base) as src:
            require(src.testzip() is None,'Corrupt source archive')
            res,count=payload(src,folder)
            with zipfile.ZipFile(temp,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as dst:
                for item in src.infolist():
                    if not item.filename.startswith(SRC): continue
                    name=item.filename[len(SRC):]
                    if name in res or name.startswith(('assets/','_CodeSignature/','tndev60x','tndev76x')) or name in ('embedded.mobileprovision','Assets.car'): continue
                    info=copy.copy(item)
                    info.filename=DST+('Orbita' if name=='TNDev' else name)
                    data=src.read(item)
                    native[info.filename]=sha(data)
                    dst.writestr(info,data)
                for name,data in res.items():
                    info=zipfile.ZipInfo(DST+name)
                    info.create_system=3
                    info.external_attr=0o100644<<16
                    dst.writestr(info,data,zipfile.ZIP_DEFLATED)
        with zipfile.ZipFile(temp) as z:
            require(z.testzip() is None and len(z.namelist())==len(set(z.namelist())),'ZIP validation failed')
            require(set(z.namelist())==set(native)|{DST+p for p in res},'Extra files')
            for name,digest in native.items(): require(sha(z.read(name))==digest,'Changed native file '+name)
            for name,data in res.items(): require(z.read(DST+name)==data,'Mismatched asset '+name)
            require(z.getinfo(DST+'Orbita').external_attr>>16 & 0o111,'Missing executable bit')
            require(z.read(DST+'Orbita')[:4] in [bytes.fromhex('cffaedfe'),bytes.fromhex('cafebabe')],'Bad iPhone binary')
            require(not plistlib.loads(z.read(DST+'Expo.plist'))['EXUpdatesEnabled'],'Unexpected OTA')
            require(json.loads(z.read(DST+'EXConstants.bundle/app.config'))['extra']['mock'],'Mock disabled')
        require(stamp==snapshot(),'Source changed after bundling')
        os.replace(temp,target)
    receipt=dict(file=target.name,bytes=target.stat().st_size,sha256=sha(target.read_bytes()),sourceSHA256=stamp,
                 baseSHA256=BASE_HASH,nativeBase='TNDev 0.4.2 (20) 762ffb8',assets=count,bundleIdentifier=APP['ios']['bundleIdentifier'],
                 hermesBytes=len(res['main.jsbundle']),nativeEntriesChecked=len(native),mock=True,updates=False,signed=False)
    target.with_suffix('.json').write_text(json.dumps(receipt,indent=2),encoding='utf8')
    print(json.dumps(receipt,indent=2))

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--tndev',type=Path,default=ROOT.parent/'TNDev')
    p.add_argument('--base',type=Path)
    args=p.parse_args()
    base=args.base or args.tndev/'.expo/repack/base-762ffb8.ipa'
    validate_runtime(args.tndev,base)
    with tempfile.TemporaryDirectory(dir=OUT) as folder:
        stamp=prepare(Path(folder))
        pack(base,Path(folder),stamp)
