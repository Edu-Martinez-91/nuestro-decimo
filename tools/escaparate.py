"""Compone las imágenes del README a partir de tools/out (python3 tools/capturas.py antes)."""
import os
from PIL import Image, ImageDraw, ImageFilter

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(RAIZ, 'tools/out')
DOCS = os.path.join(RAIZ, 'docs')
os.makedirs(DOCS, exist_ok=True)


def movil(nombre, ancho=520):
    im = Image.open(os.path.join(OUT, nombre + '.png')).convert('RGB')
    h = round(im.height * ancho / im.width)
    im = im.resize((ancho, h), Image.LANCZOS)
    r = round(ancho * 0.12)
    borde = 14
    marco = Image.new('RGBA', (ancho + borde * 2, h + borde * 2), (0, 0, 0, 0))
    m = Image.new('L', marco.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, marco.width - 1, marco.height - 1], r + borde, fill=255)
    fondo = Image.new('RGBA', marco.size, (17, 16, 21, 255))
    marco.paste(fondo, (0, 0), m)
    mi = Image.new('L', im.size, 0)
    ImageDraw.Draw(mi).rounded_rectangle([0, 0, ancho - 1, h - 1], r, fill=255)
    marco.paste(im, (borde, borde), mi)
    return marco


def lienzo(pantallas, fondo, salida, sep=60, pad=110, alto_extra=0):
    ms = [movil(n) for n in pantallas]
    w = sum(m.width for m in ms) + sep * (len(ms) - 1) + pad * 2
    h = max(m.height for m in ms) + pad * 2 + alto_extra
    c = Image.new('RGBA', (w, h), fondo)
    x = pad
    for i, m in enumerate(ms):
        y = pad + (alto_extra if i % 2 else 0)
        sombra = Image.new('RGBA', (m.width + 200, m.height + 200), (0, 0, 0, 0))
        ImageDraw.Draw(sombra).rounded_rectangle([100, 115, m.width + 100, m.height + 105], 70, fill=(0, 0, 0, 60))
        sombra = sombra.filter(ImageFilter.GaussianBlur(28))
        c.alpha_composite(sombra, (x - 100, y - 100))
        c.alpha_composite(m, (x, y))
        x += m.width + sep
    c = c.convert('RGB')
    c.thumbnail((2400, 2400), Image.LANCZOS)
    c.save(os.path.join(DOCS, salida), optimize=True)


lienzo(['inicio-light', 'detalle-light', 'premios-dark', 'amigo-light'], (244, 243, 239, 255), 'pantallas.png', alto_extra=80)
lienzo(['editor-light', 'invitar-light', 'invitacion-light'], (244, 243, 239, 255), 'compartir.png', alto_extra=60)
lienzo(['premio-detalle-dark', 'amigo-light', 'detalle-abajo-light'], (17, 16, 21, 255), 'detalles.png', alto_extra=60)
print(sorted(os.listdir(DOCS)))
