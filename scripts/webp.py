"""Packs the rooms and the upscaled 88x31s as lossless WebP in public/. Skips the ones that haven't changed.
Run from the top of the repository, after scripts/build.ts; needs Pillow."""
import glob, os
from PIL import Image

ROOMS = ('full', 'wide', 'cosy', 'snug', 'small')
LIGHTINGS = ('morning', 'day', 'sunset', 'night', 'dark')
SIZE = (1088, 128)

def pack(path, packed, size=None):
    if os.path.exists(packed) and os.path.getmtime(packed) > os.path.getmtime(path):
        return
    image = Image.open(path)
    frames, durations = [], []
    for n in range(getattr(image, 'n_frames', 1)):
        image.seek(n)
        frame = image.convert('RGBA')
        frames.append(frame.resize(size, Image.NEAREST) if size else frame)
        durations.append(image.info.get('duration') or 100)
    options = {}
    if len(frames) > 1:
        # A GIF counts repeats, a WebP counts plays. Both use 0 for forever.
        loop = image.info.get('loop')
        options = dict(save_all=True, append_images=frames[1:], duration=durations, minimize_size=True, loop=1 if loop is None else loop and loop + 1)
    os.makedirs(os.path.dirname(packed), exist_ok=True)
    frames[0].save(packed + '.new', 'WEBP', lossless=True, quality=100, method=6, **options)
    os.replace(packed + '.new', packed)

for path in glob.glob('art/8831/8x/*.*'):
    pack(path, f'public/8831/{os.path.splitext(os.path.basename(path))[0]}.webp')

# The rooms are packed at one pixel per pixel, like the canvas over them, so the browser scales both the same way.
for room in ROOMS:
    for lighting in LIGHTINGS:
        pack(f'.rooms/{room}/{lighting}.png', f'public/home/rooms/{room}/{lighting}.webp', SIZE)

# The TV's screens in one sheet: a column per chart, a row per lighting.
count = 1 + len(glob.glob('.rooms/tv/[0-9]*/'))
sheet = Image.new('RGB', (62 * count, 34 * len(LIGHTINGS)))
for n in range(count):
    for row, lighting in enumerate(LIGHTINGS):
        room = Image.open(f'.rooms/tv/{n}/{lighting}.png' if n else f'.rooms/full/{lighting}.png').convert('RGB').resize(SIZE, Image.NEAREST)
        sheet.paste(room.crop((216, 41, 278, 75)), (62 * n, 34 * row))
sheet.save('public/home/tv.webp', 'WEBP', lossless=True, quality=100, method=6)
