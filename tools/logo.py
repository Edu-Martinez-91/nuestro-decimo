"""Genera el logo (una @ que es un bombo) y la transición bombo → @.

Uso: python3 tools/logo.py   (necesita rsvg-convert)
Salida: icons/logo.svg, icons/icon-{180,192,512}.png, icons/maskable-512.png,
        img/bombo-arroba.png, img/bombo-arroba-claro.png
"""
import math, os, subprocess

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORO = ('#FFD75E', '#F2A900')
TINTA = '#111015'


def P(cx, cy, r, ang):
    a = math.radians(ang)
    return cx + r * math.cos(a), cy + r * math.sin(a)


def arco(cx, cy, r, a0, a1):
    """Arco en sentido antihorario visual (ángulos decrecientes) de a0 a a1."""
    x0, y0 = P(cx, cy, r, a0)
    x1, y1 = P(cx, cy, r, a1)
    barrido = (a0 - a1) % 360
    grande = 1 if barrido > 180 else 0
    return f'M{x0:.1f},{y0:.1f} A{r},{r} 0 {grande} 0 {x1:.1f},{y1:.1f}'


def figura(abre=1.0, a=1.0, bombo=1.0, bolas=0.0, cx=256, cy=232, R=148, w=24, color='url(#oro)', fondo=None, tam=512):
    """abre: 0 círculo cerrado → 1 hueco de la @. a: la «a» interior. bombo: varillas,
    eje, soporte y manivela. bolas: bolas sueltas dentro (solo el bombo clásico)."""
    o = []
    o.append(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="{tam}" height="{tam}">')
    o.append(f'<defs><linearGradient id="oro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{ORO[0]}"/><stop offset="1" stop-color="{ORO[1]}"/></linearGradient></defs>')
    if fondo:
        o.append(f'<rect width="512" height="512" fill="{fondo}"/>')
    g = f'fill="none" stroke="{color}" stroke-linecap="round" stroke-linejoin="round"'
    # Varillas del bombo (meridianos), por detrás.
    if bombo > 0:
        op = 0.55 * bombo
        for k in (0.30, 0.68):
            o.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{R*k:.1f}" ry="{R:.1f}" {g} stroke-width="{w*0.34:.1f}" opacity="{op:.2f}"/>')
        o.append(f'<line x1="{cx-R}" y1="{cy}" x2="{cx+R}" y2="{cy}" {g} stroke-width="{w*0.34:.1f}" opacity="{op*0.0:.2f}"/>')
    # Bolas del bombo clásico.
    if bolas > 0:
        for (dx, dy, rr) in [(-62, 92, 17), (-24, 108, 17), (16, 104, 17), (54, 90, 17), (-40, 70, 15), (2, 74, 15), (38, 62, 15)]:
            o.append(f'<circle cx="{cx+dx}" cy="{cy+dy}" r="{rr}" fill="{color}" opacity="{bolas:.2f}"/>')
    # Anillo exterior: círculo que se abre en la @ (hueco abajo a la derecha).
    hueco_ini, hueco_fin = 14, 14 + 50 * abre
    if abre <= 0.001:
        o.append(f'<circle cx="{cx}" cy="{cy}" r="{R}" {g} stroke-width="{w}"/>')
    else:
        o.append(f'<path d="{arco(cx, cy, R, hueco_ini + 360, hueco_fin)}" {g} stroke-width="{w}"/>')
    # La «a» de la @: bola central con su asta, que enlaza con el anillo.
    if a > 0:
        ra = 60
        ax = cx - 12
        sx = ax + ra
        x1, y1 = P(cx, cy, R, hueco_ini)
        o.append(f'<g opacity="{a:.2f}">')
        o.append(f'<circle cx="{ax}" cy="{cy}" r="{ra}" {g} stroke-width="{w}"/>')
        o.append(f'<path d="M{sx},{cy-ra+4} L{sx},{cy+22} C{sx},{cy+70} {x1-18:.1f},{y1+44:.1f} {x1:.1f},{y1:.1f}" {g} stroke-width="{w}"/>')
        o.append('</g>')
    # Eje, soporte y manivela: lo que hace que la @ sea un bombo.
    if bombo > 0:
        e = R + 24
        yb = cy + R + 70
        o.append(f'<g opacity="{bombo:.2f}">')
        o.append(f'<path d="M{cx-R},{cy} H{cx-e} M{cx+R},{cy} H{cx+e}" {g} stroke-width="{w*0.8:.1f}"/>')
        o.append(f'<path d="M{cx-e},{cy} L{cx-e-26},{yb} M{cx+e},{cy} L{cx+e+26},{yb} M{cx-e-48},{yb} H{cx+e+48}" {g} stroke-width="{w*0.8:.1f}"/>')
        o.append(f'<circle cx="{cx-e}" cy="{cy}" r="{w*0.62:.1f}" fill="{color}"/><circle cx="{cx+e}" cy="{cy}" r="{w*0.62:.1f}" fill="{color}"/>')
        # Manivela en el eje derecho.
        o.append(f'<path d="M{cx+e},{cy} L{cx+e+22},{cy-46} L{cx+e+46},{cy-46}" {g} stroke-width="{w*0.6:.1f}"/>')
        o.append(f'<circle cx="{cx+e+50}" cy="{cy-46}" r="{w*0.5:.1f}" fill="{color}"/>')
        o.append('</g>')
    o.append('</svg>')
    return '\n'.join(o)


def png(svg, salida, tam):
    tmp = salida + '.svg'
    open(tmp, 'w').write(svg)
    subprocess.run(['rsvg-convert', '-w', str(tam), '-h', str(tam), tmp, '-o', salida], check=True)
    os.remove(tmp)


def icono(tam, escala=0.80):
    """Icono opaco a sangre: el dibujo dentro del 80 % central (WORKFLOW §10)."""
    interior = figura(abre=1, a=1, bombo=1, color='url(#oro)')
    cuerpo = interior.split('\n', 2)[2].rsplit('</svg>', 1)[0]
    defs = interior.split('\n')[1]
    s = 512 * escala
    off = (512 - s) / 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="{tam}" height="{tam}">{defs}'
            f'<rect width="512" height="512" fill="{TINTA}"/>'
            f'<g transform="translate({off:.1f},{off+6:.1f}) scale({escala})">{cuerpo}</g></svg>')


def tira(fondo, texto, salida):
    """Cuatro pasos del bombo a la @, en una sola imagen."""
    pasos = [dict(abre=0, a=0, bombo=1, bolas=1), dict(abre=0.5, a=0.55, bombo=1, bolas=0.35),
             dict(abre=1, a=1, bombo=1, bolas=0), dict(abre=1, a=1, bombo=0, bolas=0)]
    celda, margen = 420, 40
    ancho = margen * 2 + celda * 4 + 70 * 3
    alto = celda + margen * 2
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {ancho} {alto}" width="{ancho}" height="{alto}">',
         f'<defs><linearGradient id="oro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{ORO[0]}"/><stop offset="1" stop-color="{ORO[1]}"/></linearGradient></defs>']
    if fondo:
        o.append(f'<rect width="{ancho}" height="{alto}" rx="48" fill="{fondo}"/>')
    for i, p in enumerate(pasos):
        x = margen + i * (celda + 70)
        cuerpo = figura(**p).split('\n', 2)[2].rsplit('</svg>', 1)[0]
        o.append(f'<g transform="translate({x},{margen}) scale({celda/512})">{cuerpo}</g>')
        if i < 3:
            ax = x + celda + 14
            o.append(f'<path d="M{ax},{alto/2} h42 m-14,-14 l14,14 l-14,14" fill="none" stroke="{texto}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity=".35"/>')
    o.append('</svg>')
    tmp = salida + '.svg'
    open(tmp, 'w').write('\n'.join(o))
    subprocess.run(['rsvg-convert', '-w', str(ancho), tmp, '-o', salida], check=True)
    os.remove(tmp)


if __name__ == '__main__':
    os.makedirs(os.path.join(RAIZ, 'icons'), exist_ok=True)
    os.makedirs(os.path.join(RAIZ, 'img'), exist_ok=True)
    open(os.path.join(RAIZ, 'icons/logo.svg'), 'w').write(figura())
    for t in (180, 192, 512):
        png(icono(t), os.path.join(RAIZ, f'icons/icon-{t}.png'), t)
    png(icono(512, 0.66), os.path.join(RAIZ, 'icons/maskable-512.png'), 512)
    tira(TINTA, '#ffffff', os.path.join(RAIZ, 'img/bombo-arroba.png'))
    tira('#F4F3EF', '#000000', os.path.join(RAIZ, 'img/bombo-arroba-claro.png'))
    print('ok')
