"""Assemble, verify and archive the iPhone demo on Windows using Orbita's native target."""
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import plistlib
import re
import struct
import subprocess
import tarfile
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
ENTRY = 'node_modules/expo-router/entry.js'
DST = 'Payload/Orbita.app/'
APP = json.loads(Path('app.json').read_bytes())['expo']
OUT = ROOT / '.output'
OUT.mkdir(exist_ok=True)
os.environ.update(CI='1', EXPO_NO_TELEMETRY='1', NODE_ENV='production', CONFIGURATION='Release')
INPUTS = {'package-lock.json', 'app.json', 'assets/orbita.icon/icon.json',
          'assets/orbita.icon/Assets/symbol.svg', 'assets/images/orbita/splash-icon.png',
          'modules/orbita-map/expo-module.config.json', 'modules/orbita-map/ios/OrbitaMap.podspec'}
INPUTS.update(p.as_posix() for p in Path('modules/orbita-map/ios').glob('*.swift'))


def require(condition, message):
    if not condition:
        raise RuntimeError(message)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def snapshot():
    files = [Path(n) for n in ('app.json','package.json','package-lock.json','metro.config.js','tsconfig.json')]
    for folder in ('src','assets','scripts','modules'):
        files.extend(f for f in Path(folder).rglob('*') if f.is_file() and '__pycache__' not in str(f))
    dig = hashlib.sha256()
    for f in sorted(files):
        dig.update(f.as_posix().encode())
        dig.update(bytes.fromhex(sha(f.read_bytes())))
    return dig.hexdigest()


def check_local_modules():
    lock = json.loads(Path('package-lock.json').read_bytes())['packages']
    for module in list(lock['']['dependencies']) + ['hermes-compiler']:
        key = 'node_modules/' + module
        installed = json.loads(Path(key, 'package.json').read_bytes())
        require(lock[key]['version'] == installed['version'], 'Incompatible ' + module)
    require(APP['extra']['mock'] and not APP['updates']['enabled'], 'Offline mock required')
    require(APP['ios']['bundleIdentifier'] == 'app.ompodev.orbita', 'Wrong bundle identifier')


def check_name(name):
    path = PurePosixPath(name)
    require(name and not path.is_absolute() and '..' not in path.parts and path.as_posix() == name
            and ':' not in name and '\\' not in name, 'Invalid path ' + name)


def check_macho(blob):
    # arm64, executable, LC_BUILD_VERSION platform iOS (not the simulator).
    magic, cpu, _, kind, count = struct.unpack_from('<5I', blob)
    require((magic, cpu, kind) == (0xfeedfacf, 0x100000c, 2), 'Expected an arm64 MH_EXECUTE')
    offset = 32
    for _ in range(count):
        cmd, size = struct.unpack_from('<II', blob, offset)
        if cmd == 0x32:
            require(struct.unpack_from('<I', blob, offset + 8)[0] == 2, 'Not a physical iOS target')
            return
        require(size >= 8, 'Invalid Mach-O load command')
        offset += size
    raise RuntimeError('Missing LC_BUILD_VERSION')


def native_files(base, expected):
    files = {}
    with tarfile.open(base, 'r:gz') as archive:
        for member in archive:
            name = member.name.removeprefix('./')
            if member.isdir():
                continue
            check_name(name)
            require(member.isfile() and name not in files, 'Invalid native entry ' + name)
            files[name] = (archive.extractfile(member).read(), member.mode & 0o777)
    revision = files.pop('commit.txt')[0].decode().strip()
    require(re.fullmatch('[0-9a-f]{40}', revision), 'Missing source revision')
    if expected:
        require(revision == expected, 'Unexpected native revision')
    checksums = {}
    for line in files.pop('inputs.sha256')[0].decode().splitlines():
        digest, name = line.split(None, 1)
        checksums[name] = digest
    require(set(checksums) == INPUTS, 'Missing or extra build inputs')
    for name, digest in checksums.items():
        content = Path(name).read_bytes()
        if not name.endswith('.png'):
            content = content.replace(b'\r\n', b'\n')
        require(sha(content) == digest, 'Native input changed, rebuild ' + name)
    native = {}
    for path, entry in files.items():
        require(path.startswith('Orbita.app/'), 'Unexpected target ' + path)
        name = path.removeprefix('Orbita.app/')
        require(name not in ('main.jsbundle','EXUpdates.bundle/app.manifest','embedded.mobileprovision')
                and not name.startswith(('assets/','_CodeSignature/')), 'Unexpected payload ' + name)
        native[name] = entry
    info = plistlib.loads(native['Info.plist'][0])
    for k, v in {
        'CFBundleIdentifier': APP['ios']['bundleIdentifier'], 'CFBundleExecutable': 'Orbita',
        'CFBundleDisplayName': APP['ios']['infoPlist']['CFBundleDisplayName'],
        'CFBundleShortVersionString': APP['version'], 'CFBundleVersion': APP['ios']['buildNumber'],
        'CFBundleSupportedPlatforms': ['iPhoneOS']
    }.items():
        require(info.get(k) == v, f'{k} mismatch: {info.get(k)!r}')
    icon = info['CFBundleIcons']['CFBundlePrimaryIcon']['CFBundleIconName']
    require(icon and len(native['Assets.car'][0]) > 1024, 'Missing Apple icon catalog')
    storyboard = info['UILaunchStoryboardName'] + '.storyboardc/'
    require(any(p.startswith(storyboard) and p.endswith('.nib') for p in native), 'Missing launch screen')
    require(native['Orbita'][1] & 0o111, 'Missing executable bit')
    check_macho(native['Orbita'][0])
    require(b'OrbitaMapModule' in native['Orbita'][0], 'MapKit module missing from executable')
    require(not plistlib.loads(native['Expo.plist'][0])['EXUpdatesEnabled'], 'OTA enabled')
    config = json.loads(native['EXConstants.bundle/app.config'][0])
    require(config['extra']['mock'] and config['slug'] == 'orbita', 'Invalid embedded config')
    return native, revision, info


def prepare(folder):
    stamp=snapshot()
    subprocess.run(['node','node_modules/typescript/bin/tsc','--noEmit'],check=True)
    subprocess.run(['node','--test',*map(str, sorted(Path('tests').glob('*.test.mjs')))],check=True)
    # Hermes embeds the debug source filename. Keep the user's absolute home path out of it.
    cache = Path('.cache/metro')
    cache.mkdir(parents=True, exist_ok=True)
    env = {**os.environ, 'TMP': str(cache), 'TEMP': str(cache), 'TMPDIR': str(cache)}
    subprocess.run(['node','node_modules/expo/bin/cli','export:embed','--platform','ios','--dev','false','--bytecode','--entry-file',ENTRY,'--bundle-output',str(folder/'main.jsbundle'),'--assets-dest',str(folder),'--max-workers','3'],check=True,env=env)
    script="require('expo-updates/utils/build/createManifestForBuildAsync').createManifestForBuildAsync('ios',process.cwd(),process.argv[1],process.argv[2]).catch(e=>{console.error(e);process.exitCode=1})"
    subprocess.run(['node','-e',script,str(folder),ENTRY],check=True)
    require(stamp==snapshot(),'Source changed while building')
    return stamp


def payload(folder):
    bundle = (folder/'main.jsbundle').read_bytes()
    require(bundle[:8].hex() == 'c61fbc03c103191f', 'Not a Hermes bytecode bundle')
    require(str(Path.home()).encode() not in bundle, 'Absolute user path in bundle')
    raw=(folder/'app.manifest').read_bytes()
    manifest=json.loads(raw)
    require(len(manifest['assets'])>0,'Empty asset manifest')
    res={'main.jsbundle':bundle}
    unique={}
    for entry in manifest['assets']:
        name=entry['nsBundleDir']+'/'+entry['nsBundleFilename']+'.'+entry['type']
        require(name.startswith('assets/') and '..' not in name,'Invalid asset path '+name)
        check_name(name)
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

    for image in ['splash-icon.png','light-icon.png','dark-icon.png']:
        require('assets/assets/images/orbita/'+image in res, 'Missing brand resource '+image)
    return res


def pack(base, native, revision, info, resources, stamp):
    target = OUT / ('Orbita-' + APP['version'] + '-mock-unsigned.ipa')
    require(native.keys().isdisjoint(resources), 'Bundle would overwrite Apple resources')
    entries = {**native, **{n:(d, 0o644) for n,d in resources.items()}}
    with tempfile.TemporaryDirectory(dir=OUT) as tempdir:
        temp = Path(tempdir) / target.name
        with zipfile.ZipFile(temp, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
            for name, (data, mode) in sorted(entries.items()):
                check_name(name)
                entry = zipfile.ZipInfo(DST + name)
                entry.create_system = 3
                entry.external_attr = (0o100000 | mode) << 16
                archive.writestr(entry, data, zipfile.ZIP_DEFLATED)
        with zipfile.ZipFile(temp) as archive:
            require(archive.testzip() is None and len(archive.namelist()) == len(entries), 'ZIP validation failed')
            for name, (data, mode) in entries.items():
                entry = archive.getinfo(DST + name)
                require(archive.read(entry) == data, 'Mismatched file ' + name)
                require((entry.external_attr >> 16) == (0o100000 | mode), 'Mismatched mode ' + name)
            check_macho(archive.read(DST+'Orbita'))
        require(stamp == snapshot(), 'Source changed after bundling')
        os.replace(temp, target)
    receipt = dict(
        file=target.name, bytes=target.stat().st_size, sha256=sha(target.read_bytes()),
        sourceSHA256=stamp, baseSHA256=sha(base.read_bytes()), nativeRevision=revision,
        executableSHA256=sha(native['Orbita'][0]), nativeEntriesChecked=len(native),
        bundleIdentifier=info['CFBundleIdentifier'], build=info['CFBundleVersion'],
        minimumOS=info['MinimumOSVersion'], icon=info['CFBundleIcons']['CFBundlePrimaryIcon']['CFBundleIconName'],
        launch=info['UILaunchStoryboardName'], assetCatalogBytes=len(native['Assets.car'][0]),
        assets=sum(k.startswith('assets/') for k in resources), hermesBytes=len(resources['main.jsbundle']),
        hermesSHA256=sha(resources['main.jsbundle']), mock=True, updates=False, signed=False
    )
    target.with_suffix('.json').write_text(json.dumps(receipt, indent=2), encoding='utf8')
    print(json.dumps(receipt, indent=2))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', type=Path, default=ROOT / '.cache/apple-111/orbita-native.tgz')
    parser.add_argument('--revision', help='Expected full commit of the native artifact')
    parser.add_argument('--check-base', action='store_true')
    args = parser.parse_args()
    check_local_modules()
    native, revision, info = native_files(args.base, args.revision)
    print('Native target:', info['CFBundleIdentifier'], info['CFBundleVersion'], revision)
    if not args.check_base:
        with tempfile.TemporaryDirectory(dir=OUT) as directory:
            folder = Path(directory)
            stamp = prepare(folder)
            pack(args.base, native, revision, info, payload(folder), stamp)


if __name__ == '__main__':
    main()
