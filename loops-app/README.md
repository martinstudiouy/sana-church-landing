# Sana Loops

Generador de loops animados y fondos para letras del equipo de medios de Sana Church.
Corre 100 % en el navegador: no necesita servidor ni cuentas.

- **Código fuente:** esta carpeta (`loops-app/`).
- **App publicada:** la carpeta `../loops/` es el build estático y se sirve en `https://<dominio-de-la-landing>/loops/`.

## Requisitos

- Node.js 20 o superior.
- Para exportar MP4: Chrome o Edge actualizados (usan WebCodecs). Firefox y Safari reproducen y exportan PNG, pero la exportación de video depende de su soporte de H.264.

## Correrla en tu compu

```bash
cd loops-app
npm install
npm run dev
```

Abrí la dirección que muestra la terminal (por ejemplo `http://localhost:5173/loops/`).

## Publicarla

La landing ya está conectada a Vercel como sitio estático, así que `/loops` se publica sola con cada push a `main`. Después de cambiar algo:

```bash
cd loops-app
npm run build      # regenera ../loops
cd ..
git add loops loops-app
git commit -m "Sana Loops: <cambio>"
git push
```

> El build se guarda en el repo a propósito: así la landing sigue sin paso de compilación en Vercel.

## Cómo está armada

| Carpeta | Qué hay |
| --- | --- |
| `src/engine/glsl.ts` | Ruido 4D cíclico, desenfoque y composición (brillo, modo letras, viñeta, logo, grano, dithering). |
| `src/engine/styles.ts` | Los 10 estilos, cada uno es un shader `scene(p)`. |
| `src/engine/renderer.ts` | Motor WebGL2: escena → desenfoque → composición. |
| `src/engine/exporter.ts` | Exportación MP4 H.264 (WebCodecs + mp4-muxer) y PNG. |
| `src/data/presets.ts` | Paletas por momento del servicio. |
| `src/data/repo.ts` | Guardado local en IndexedDB detrás de una interfaz `LoopRepository` / `BrandRepository`. |
| `src/ui/` | Pantallas: Inicio, Editor, Exportar, Biblioteca, Kit de marca, Proyección. |

### Loop perfecto

Todo se calcula a partir de una fase `φ ∈ [0, 1)`. El ruido se recorre sobre un círculo en 4D
(`snoise(x, y, R·cos 2πφ, R·sin 2πφ)`) y las órbitas, giros y parpadeos usan múltiplos enteros de `2πφ`.
Al exportar se renderizan los cuadros `i/N` con `i = 0…N-1`, así que el cuadro siguiente al último es exactamente el primero.

### Agregar un estilo

1. Sumá una entrada en `STYLES` (`src/engine/styles.ts`) con una función GLSL `vec3 scene(vec2 p)`.
2. Usá sólo `uPhase` para el tiempo: `ln()`/`lfbm()` para ruido cíclico, o `sin(TAU * uPhase * uCycles)` para movimientos periódicos.

### Pasar a cuentas y nube

Las pantallas sólo usan `repo.loops` y `repo.brand`. Para sincronizar en la nube, implementá esas interfaces
con un backend (por ejemplo Supabase: tabla `loops` con el mismo formato que `SavedLoop` + auth) y cambiá el export `repo`.
