"""Rebuild app icons from art/icon-pixel.png (the snapped pixel-art master)."""
from PIL import Image
src = Image.open('art/icon-pixel.png').convert('RGB')
big = src.resize((src.width * 10, src.height * 10), Image.NEAREST)
def out(size, name):
    big.resize((size, size), Image.LANCZOS).save(f'docs/icons/{name}')
out(180, 'apple-touch-icon.png'); out(192, 'icon-192.png'); out(512, 'icon-512.png'); out(32, 'favicon-32.png')
bg = Image.new('RGB', (512, 512), src.getpixel((src.width // 2, src.height - 2)))
bg.paste(big.resize((410, 410), Image.LANCZOS), (51, 51)); bg.save('docs/icons/icon-maskable-512.png')
