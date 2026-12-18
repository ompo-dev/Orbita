"""Compare the installed Release simulator resources with the completed Windows IPA."""
import hashlib
import json
from pathlib import Path, PurePosixPath
import plistlib
import re
import struct
import tarfile
import unittest
import zipfile

ROOT = Path(__file__).resolve().parents[1]
CONFIG = json.loads((ROOT / 'app.json').read_bytes())['expo']
IPA = ROOT / '.output' / f"Orbita-{CONFIG['version']}-mock-unsigned.ipa"
SIM = ROOT / '.cache/sim-build-111/ios-simulator.tgz'
PREFIX = 'Payload/Orbita.app/'


def hermes_without_source_path(code):
    """Check the v98 debug file table, skipping only the host-specific source path."""
    if code[:12] != bytes.fromhex('c61fbc03c103191f62000000'):
        raise ValueError('Unexpected Hermes bytecode format')
    if len(code) != struct.unpack_from('<I', code, 32)[0]:
        raise ValueError('Invalid Hermes length')
    if hashlib.sha1(code[:-20]).digest() != code[-20:]:
        raise ValueError('Invalid Hermes footer')
    locations = list(re.finditer(
        rb'(?:/Users/runner/[^\x00]+/Release-iphonesimulator/main\.jsbundle|'
        rb'\.cache[\\/]metro[\\/]expo-bundler-[0-9.\-]+[\\/]index\.js)\x00', code))
    if len(locations) != 1:
        raise ValueError('Unknown Hermes debug filename. Compare the exact bundle in the simulator.')
    match = locations[0]
    offset = match.start()
    length = len(match[0]) - 1
    for delta in (4, 20):
        if struct.unpack_from('<I', code, offset - delta)[0] != length:
            raise ValueError('Debug table length mismatch')
    return (code[:32], code[36:offset-20], code[offset-16:offset-4], code[offset+length:-20])


class TestRelease(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.zip = zipfile.ZipFile(IPA)
        cls.addClassCleanup(cls.zip.close)
        cls.sim = tarfile.open(SIM)
        cls.addClassCleanup(cls.sim.close)

    def test_release_matches_receipt(self):
        receipt = json.loads(IPA.with_suffix('.json').read_bytes())
        self.assertEqual(hashlib.sha256(IPA.read_bytes()).hexdigest(), receipt['sha256'])
        self.assertIsNone(self.zip.testzip())
        self.assertEqual(len(self.zip.namelist()), len(set(self.zip.namelist())))
        self.assertTrue(all(p.startswith(PREFIX) for p in self.zip.namelist()))

    def test_apple_target_and_resources(self):
        info = plistlib.loads(self.zip.read(PREFIX + 'Info.plist'))
        self.assertEqual(info['CFBundleIdentifier'], CONFIG['ios']['bundleIdentifier'])
        self.assertEqual(info['CFBundleVersion'], CONFIG['ios']['buildNumber'])
        self.assertEqual(info['CFBundleSupportedPlatforms'], ['iPhoneOS'])
        self.assertEqual(info['CFBundleIcons']['CFBundlePrimaryIcon']['CFBundleIconName'], CONFIG['slug'])
        self.assertTrue(self.zip.read(PREFIX + 'Assets.car'))
        self.assertTrue(self.zip.read(PREFIX + info['UILaunchStoryboardName'] + '.storyboardc/Info.plist'))
        self.assertTrue(json.loads(self.zip.read(PREFIX + 'EXConstants.bundle/app.config'))['extra']['mock'])
        self.assertFalse(plistlib.loads(self.zip.read(PREFIX + 'Expo.plist'))['EXUpdatesEnabled'])

    def test_map_and_reactions_are_packaged(self):
        main = self.zip.read(PREFIX+'Orbita')
        bundle = self.zip.read(PREFIX+'main.jsbundle')
        for marker in (b'OrbitaMapModule', b'MapKit.framework/MapKit', b'SceneKit.framework/SceneKit'):
            self.assertTrue(marker in main, marker.decode()+' not linked')
        for marker in (b'OrbitaMap', b'Reagir: ', b'Te amo!', b'orbita.v1'):
            self.assertTrue(marker in bundle, marker.decode()+' missing from Hermes')
        grid = json.loads((ROOT/'src/data/earth.json').read_bytes())['grid'].encode()
        self.assertTrue(len(grid) == 16200 and grid in bundle)
        for photo in ('bia', 'gui', 'leo', 'lia'):
            packaged = self.zip.read(PREFIX+'assets/assets/'+photo+'.jpg')
            self.assertTrue(packaged == (ROOT/'assets'/(photo+'.jpg')).read_bytes(), photo)

    def test_framework_references(self):
        main = PREFIX + 'Orbita'
        self.assertTrue(self.zip.getinfo(main).external_attr >> 16 & 0o111)
        binaries = [main]
        for p in self.zip.namelist():
            if p.endswith('.framework/Info.plist'):
                executable = plistlib.loads(self.zip.read(p))['CFBundleExecutable']
                binaries.append(str(PurePosixPath(p).parent / executable))
        self.assertGreater(len(binaries), 1)
        for name in binaries:
            data = self.zip.read(name)
            magic, cpu, _, kind, count = struct.unpack_from('<5I', data)
            self.assertEqual((magic,cpu,kind), (0xfeedfacf, 0x100000c, 2 if name == main else 6))
            position = 32
            platform = None
            for _ in range(count):
                cmd, length = struct.unpack_from('<II', data, position)
                self.assertGreaterEqual(length, 8)
                if cmd == 0x32:
                    platform = struct.unpack_from('<I', data, position + 8)[0]
                if cmd in (0x0c, 0x80000018, 0x8000001f, 0x80000023):
                    start = position + struct.unpack_from('<I', data, position + 8)[0]
                    dep = data[start:data.index(b'\0', start)].decode()
                    if dep.startswith('@rpath/') and not dep.startswith('@rpath/libswift'):
                        self.assertIn(PREFIX + 'Frameworks/' + dep[7:], binaries, name)
                position += length
            self.assertEqual(platform, 2, name)

    def test_simulator_assets(self):
        assets = {p[len(PREFIX):] for p in self.zip.namelist() if p.startswith(PREFIX+'assets/')}
        sim_assets = {m.name[len('Orbita.app/'):] for m in self.sim if m.isfile() and m.name.startswith('Orbita.app/assets/')}
        self.assertEqual(assets, sim_assets)
        self.assertTrue(assets)
        for name in assets:
            with self.subTest(asset=name):
                self.assertTrue(self.zip.read(PREFIX+name) == self.sim.extractfile('Orbita.app/'+name).read())

    def test_simulator_hermes(self):
        local = self.zip.read(PREFIX+'main.jsbundle')
        simulated = self.sim.extractfile('Orbita.app/main.jsbundle').read()
        self.assertTrue(local == simulated or
                        hermes_without_source_path(local) == hermes_without_source_path(simulated))


if __name__ == '__main__':
    unittest.main(verbosity=2)
