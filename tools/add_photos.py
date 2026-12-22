#!/usr/bin/env python3
"""Add photos from a folder to the wall, sorted by the camera in each file's metadata.

  python3 tools/add_photos.py ~/Desktop/new-photos                 # look only: which camera is each file?
  python3 tools/add_photos.py ~/Desktop/new-photos --plan plan.json  # add them, using the plan

The look-only run prints a table and writes a plan skeleton next to nothing in the repo
(pass --write-plan plan.json). The plan maps each file to {"camera": slug, "alt": description}.
Every photo needs a description before it is added. Needs macOS (sips) and Pillow.
Published copies carry no metadata, so GPS and other details never leave this machine.
"""
import argparse, html, json, os, re, subprocess, sys, tempfile
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PHOTOS = os.path.join(ROOT, 'images/photos')
INDEX = os.path.join(ROOT, 'photos.html')
KINDS = ('.jpg', '.jpeg', '.png', '.heic', '.heif', '.tif', '.tiff', '.cr2', '.cr3', '.dng', '.nef', '.arw', '.raf')
FULL_EDGE, WALL_HEIGHT = 2400, 1200


def cameras():
    """Slugs of the camera sections that exist in photos.html."""
    return re.findall(r'<section class="cam" id="([^"]+)"', open(INDEX).read())


def guess(make, model):
    """Camera slug from metadata, or None. Film and Polaroid scans cannot be told from metadata."""
    m = f'{make} {model}'.lower()
    for needle, slug in (('a1300', 'canon-a1300'), ('x100vi', 'fujifilm-x100vi'), ('x100v', 'fujifilm-x100v'), ('5d mark iii', 'canon-5d-mark-iii'), ('60d', 'canon-60d'), ('iphone', 'iphone'), ('p90', 'nikon-p90')):
        if needle in m:
            return slug
    if re.search(r'\bgr ii\b', m):
        return 'ricoh-gr-ii'
    return None


def meta(path):
    out = subprocess.run(['sips', '-g', 'make', '-g', 'model', '-g', 'creation', path], capture_output=True, text=True).stdout
    get = lambda k: next((l.split(': ', 1)[1].strip() for l in out.splitlines() if l.strip().startswith(k + ':')), '')
    clean = lambda v: '' if v == '<nil>' else v
    when = clean(get('creation'))
    try:  # an export rewrites the file's date; the shutter date is in the Exif block
        when = Image.open(path).getexif().get_ifd(0x8769).get(36867) or when
    except Exception:
        pass
    return clean(get('make')), clean(get('model')), when


def scan(folder):
    rows = []
    for name in sorted(os.listdir(folder)):
        if name.startswith('.') or not name.lower().endswith(KINDS):
            continue
        make, model, when = meta(os.path.join(folder, name))
        rows.append({'file': name, 'make': make, 'model': model, 'taken': when, 'camera': guess(make, model)})
    return rows


def load(path):
    """Open any supported file as an upright RGB image with no metadata attached."""
    if not path.lower().endswith(('.jpg', '.jpeg', '.png')):
        tmp = tempfile.NamedTemporaryFile(suffix='.jpg', delete=False).name
        subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '95', path, '--out', tmp], check=True, capture_output=True)
        path = tmp
    return ImageOps.exif_transpose(Image.open(path)).convert('RGB')


def add(folder, plan):
    known = cameras()
    rows = [r for r in scan(folder) if r['file'] in plan]
    missing = [r['file'] for r in rows if not plan[r['file']].get('alt') or plan[r['file']].get('camera') not in known]
    if missing:
        sys.exit(f'These need a camera from {known} and a description in the plan: {missing}')
    page = open(INDEX).read()
    number = max(int(n) for n in re.findall(r'/(\d{3})\.jpg"', page)) + 1
    rows.sort(key=lambda r: (r['taken'] or '9', r['file']))          # oldest first, like the wall
    for r in rows:
        slug, alt = plan[r['file']]['camera'], plan[r['file']]['alt']
        im = load(os.path.join(folder, r['file']))
        os.makedirs(f'{PHOTOS}/{slug}/wall', exist_ok=True)
        full = im.copy()
        full.thumbnail((FULL_EDGE, FULL_EDGE))
        full.save(f'{PHOTOS}/{slug}/{number:03d}.jpg', 'JPEG', quality=90, optimize=True)
        im.thumbnail((4000, WALL_HEIGHT))
        im.save(f'{PHOTOS}/{slug}/wall/{number:03d}.jpg', 'JPEG', quality=80, optimize=True, progressive=True)
        line = (f'      <a class="ph" href="images/photos/{slug}/{number:03d}.jpg" style="--r:{im.width / im.height:.4f}" '
                f'data-w="{full.width}" data-h="{full.height}"><img src="images/photos/{slug}/wall/{number:03d}.jpg" '
                f'width="{im.width}" height="{im.height}" alt="{html.escape(alt)}" loading="lazy" decoding="async"></a>\n')
        start = page.index(f'<section class="cam" id="{slug}"')
        end = page.index('    </section>', start)
        page = page[:end] + line + page[end:]
        print(f'{r["file"]} -> {slug}/{number:03d}.jpg')
        number += 1
    for slug in known:                                               # keep each "N photographs" line true
        start = page.index(f'<section class="cam" id="{slug}"')
        end = page.index('    </section>', start)
        count = page[start:end].count('class="ph"')
        page = page[:start] + re.sub(r'<p>\d+ photographs?</p>', f'<p>{count} photograph{"" if count == 1 else "s"}</p>', page[start:end], count=1) + page[end:]
    seen = 0
    def eager(m):                                                   # only the first three frames load eagerly
        nonlocal seen
        seen += 1
        tag = re.sub(r' (fetchpriority="high"|loading="lazy")', '', m.group(0))
        return tag.replace(' decoding=', (' fetchpriority="high"' if seen == 1 else '' if seen <= 3 else ' loading="lazy"') + ' decoding=')
    page = re.sub(r'<a class="ph".*?</a>', eager, page)
    open(INDEX, 'w').write(page)


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('folder')
    ap.add_argument('--plan', help='JSON plan to apply: {"file.jpg": {"camera": "slug", "alt": "..."}}')
    ap.add_argument('--write-plan', help='write a plan skeleton here after looking')
    a = ap.parse_args()
    folder = os.path.expanduser(a.folder)
    if a.plan:
        add(folder, json.load(open(a.plan)))
    else:
        rows = scan(folder)
        for r in rows:
            print(f'{r["file"]:<32} {(r["make"] + " " + r["model"]).strip() or "(no camera in metadata)":<34} {r["taken"] or "-":<20} -> {r["camera"] or "?"}')
        print(f'{len(rows)} photos; cameras on the wall: {", ".join(cameras())}')
        if a.write_plan:
            json.dump({r['file']: {'camera': r['camera'], 'alt': ''} for r in rows}, open(a.write_plan, 'w'), indent=1)
