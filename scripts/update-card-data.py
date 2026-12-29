"""Move every pinned card source to its latest commit and rebuild the bundles.

Usage: python3 scripts/update-card-data.py
Writes scripts/source-pins.json and public/engine/*. Run npm test before shipping.
"""
import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
PINS = ROOT / 'scripts/source-pins.json'
BASE = ROOT / '.sources'
SPARSE = {'KoreanCardCatalog': 'data/cards'}


def git(*args):
    return subprocess.check_output(['git', *args], text=True).strip()


def checkout(name, url):
    path = BASE / name
    if not path.exists():
        path.mkdir(parents=True)
        git('-C', str(path), 'init', '-q')
        git('-C', str(path), 'remote', 'add', 'origin', url)
        if name in SPARSE:
            git('-C', str(path), 'sparse-checkout', 'set', '--cone', SPARSE[name])
    # Ask for blobs lazily only where most of the repository is never read.
    lazy = ['--filter=blob:none'] if name in SPARSE else []
    git('-C', str(path), 'fetch', '-q', '--depth', '1', *lazy, 'origin', 'HEAD')
    git('-C', str(path), 'checkout', '-q', '--detach', 'FETCH_HEAD')
    return git('-C', str(path), 'rev-parse', 'HEAD')


def main():
    pins = json.loads(PINS.read_text(encoding='utf-8'))
    before = {name: pin['commit'] for name, pin in pins.items()}
    for name, pin in pins.items():
        pin['commit'] = checkout(name, pin['url'])
    changed = [name for name in pins if pins[name]['commit'] != before[name]]
    if not changed:
        print('Card data is already current.')
        return
    PINS.write_text(json.dumps(pins, indent=2) + '\n', encoding='utf-8')
    # The Korean steps read the card list and manifest written by prepare-assets.
    for script, *args in (
        ['prepare-assets.py'],
        ['prepare-ko.py', str(BASE / 'KoreanCardCatalog/data/cards')],
        ['prepare-ko-strings.py', str(BASE / 'KoreanEffectStrings/cards.cdb')],
    ):
        subprocess.run([sys.executable, str(ROOT / 'scripts' / script), *args], check=True)
    print('Updated: ' + ', '.join(changed))


if __name__ == '__main__':
    main()
