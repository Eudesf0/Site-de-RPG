import math, sys
def arco(cx, cy, R, e, cut, base):
    # arco mourisco "ultrapassado apontado": dois arcos que se encontram no topo
    dy = cut - cy
    dx = math.sqrt(R*R - dy*dy)
    xl = cx + e - dx; xr = cx - e + dx
    apex = cy - math.sqrt(R*R - e*e)
    f = lambda v: f"{v:.1f}"
    return (f"M{f(xl)} {f(base)} L{f(xl)} {f(cut)} A{R} {R} 0 0 1 {f(cx)} {f(apex)} "
            f"A{R} {R} 0 0 1 {f(xr)} {f(cut)} L{f(xr)} {f(base)} Z")
ext = arco(128, 122, 90, 13, 168, 214)
inn = arco(128, 122, 66, 10, 168, 214)
trim = arco(128, 122, 78, 11.5, 168, 214)
trim = ' '.join(trim.replace(' Z','').split(' '))  # caminho aberto: sem a linha da base
simbolo = f'''
  <defs>
    <linearGradient id="queijo" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0" stop-color="#FFD54A"/><stop offset=".55" stop-color="#FFC928"/><stop offset="1" stop-color="#E08B1F"/>
    </linearGradient>
    <radialGradient id="brilho" cx=".5" cy=".42" r=".55">
      <stop offset="0" stop-color="#FFC928" stop-opacity=".22"/><stop offset="1" stop-color="#FFC928" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="faixa"><path d="{ext}"/></clipPath>
  </defs>
  <circle cx="128" cy="124" r="116" fill="url(#brilho)"/>
  <!-- arco de queijo -->
  <path d="{ext}" fill="url(#queijo)"/>
  <g clip-path="url(#faixa)" fill="#E08B1F">
    <circle cx="50" cy="146" r="6"/><circle cx="78" cy="62" r="4.5"/><circle cx="206" cy="132" r="7"/><circle cx="204" cy="186" r="3.5"/>
  </g>
  <path d="{trim}" fill="none" stroke="#FFF1B8" stroke-opacity=".6" stroke-width="1.6" stroke-dasharray="0.1 5" stroke-linecap="round"/>
  <!-- interior da toca -->
  <path d="{inn}" fill="#141210"/>
  <path d="M120 76 l2.2 6.3 6.3 2.2 -6.3 2.2 -2.2 6.3 -2.2 -6.3 -6.3 -2.2 6.3 -2.2z" fill="#FFC928" transform="translate(44 -4) scale(.8)"/>
  <circle cx="106" cy="70" r="1.3" fill="#F6E9D7" opacity=".7"/><circle cx="150" cy="96" r="1" fill="#F6E9D7" opacity=".5"/>
  <!-- jerboa -->
  <g fill="#F6E9D7">
    <path d="M104 190 C 80 204, 50 200, 36 168" fill="none" stroke="#F6E9D7" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M36 168 c -6 -10 -6 -20 -1 -27 c 6 7 8 17 1 27z"/>
    <path d="M35.5 150 c -2.6 -3.4 -3 -7 -1 -9.5 c 2.6 2.4 3.3 6 1 9.5z" fill="#141210"/>
    <ellipse cx="124" cy="208" rx="22" ry="4.6"/>
    <ellipse cx="122" cy="164" rx="21" ry="27" transform="rotate(-22 122 164)"/>
    <ellipse cx="113" cy="186" rx="16" ry="19" stroke="#141210" stroke-width="2"/>
    <ellipse cx="146" cy="160" rx="7" ry="3.2" transform="rotate(35 146 160)"/>
    <ellipse cx="123" cy="104" rx="11" ry="17" transform="rotate(-24 123 104)"/>
    <ellipse cx="141" cy="101" rx="10.5" ry="16.5" transform="rotate(12 141 101)"/>
    <ellipse cx="123.5" cy="106" rx="6" ry="11" transform="rotate(-24 123 104)" fill="#E9B97A"/>
    <ellipse cx="141" cy="103.5" rx="5.6" ry="10.5" transform="rotate(12 141 101)" fill="#E9B97A"/>
    <circle cx="137" cy="129" r="17"/>
    <ellipse cx="151" cy="134" rx="11" ry="8" transform="rotate(14 151 134)"/>
    <circle cx="145.5" cy="125" r="3.8" fill="#141210"/>
    <circle cx="146.8" cy="123.7" r="1.1"/>
    <circle cx="161" cy="134.5" r="2.1" fill="#141210"/>
    <g stroke="#F6E9D7" stroke-width="1" stroke-linecap="round" opacity=".8">
      <path d="M158 138 l14 -2 M158 140 l13 3 M157 141 l10 7"/>
    </g>
  </g>
  <!-- dunas -->
  <path d="M8 222 C 40 204, 70 206, 100 214 C 130 222, 160 206, 196 208 C 220 210, 238 216, 248 222 Z" fill="#E08B1F"/>
  <path d="M30 226 C 70 214, 110 218, 140 224 C 175 230, 205 216, 236 224 L 236 228 L 30 228 Z" fill="#B86A12" opacity=".9"/>
'''
open('simbolo-corpo.svg','w').write(simbolo)
open('simbolo.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 236" role="img" aria-label="A Toca do Queijo">{simbolo}</svg>\n')

fav_ext = arco(32, 33, 27, 4, 44, 62)
fav_inn = arco(32, 33, 18, 3, 44, 62)
fav = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs><linearGradient id="q" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#FFD54A"/><stop offset="1" stop-color="#E08B1F"/></linearGradient></defs>
  <path d="{fav_ext}" fill="url(#q)"/>
  <path d="{fav_inn}" fill="#141210"/>
  <g fill="#F6E9D7">
    <ellipse cx="28" cy="27" rx="4" ry="7" transform="rotate(-22 28 27)"/>
    <ellipse cx="36" cy="26" rx="3.8" ry="6.8" transform="rotate(14 36 26)"/>
    <circle cx="32" cy="38" r="7.5"/>
    <ellipse cx="32" cy="52" rx="9" ry="10"/>
    <ellipse cx="38" cy="40" rx="5" ry="4" transform="rotate(14 38 40)"/>
    <circle cx="35.5" cy="36.5" r="1.7" fill="#141210"/>
  </g>
</svg>
'''
open('favicon.svg','w').write(fav)
