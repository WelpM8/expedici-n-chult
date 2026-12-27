# Tarjetas de los guías

Dibuja las cartas de `assets/cards` (2000 × 1084). Necesita Python con OpenCV, NumPy y Pillow, y Node con Playwright y Chrome.

1. `crop.py`: qué trozo de cada imagen de origen lleva el retrato (`CARD_SRC` es la carpeta). Escribe `p_<clave>.png`.
2. `bg.py [clave…]`: papel, brochazo pintado y retrato, con los colores de `cfg.py`. Crea antes la carpeta `b`. Si el recorte se come algo, `HINT` y `FADE` en `make.py`. Los dibujos a tinta sobre papel claro (`FLAT`) se recortan por la línea negra; `q_<clave>.png`, si existe, es un recorte hecho aparte (el de Shago).
3. `cards.mjs [clave…]`: la letra y los dibujos (`CARD_FONTS`, `CHROME` y `PLAYWRIGHT` dicen dónde están las fuentes, el navegador y el paquete). Avisa si un renglón se sale.
4. `join.py [clave…]`: junta las dos capas en `out_<clave>.png`. Se guarda como WebP, calidad 88.

`faces.py [clave…]` saca de `b/<clave>.png` la cara redonda de las ventanas (`assets/guides/<clave>-face.webp`).

Fuentes (de Google Fonts, licencia libre): La Belle Aurore, Covered By Your Grace, Reenie Beanie, Gochi Hand, Mansalva, Rock Salt, Kalam, Schoolbell, Architects Daughter, Zeyada, Permanent Marker.

Cada tarjeta de un guía de la aventura cuenta lo mismo que su original, en el mismo orden y con su tono (Salida despelleja a los demás, Hew presume, Río y Jarro van contra Jobal); lo añadido va solo como nota al margen. Lo pidió el usuario.

El texto lleva el precio de `GUIDES`, habla de «ustedes» y no cuenta nada de `Secret`.
