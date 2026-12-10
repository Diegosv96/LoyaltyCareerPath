# LoyaltyCareerPath

Web estática que muestra un **path de aprendizaje de Salesforce Loyalty Management** como un roadmap interactivo, al estilo de https://roadmap.sh/devops: un camino vertical de temas que se desbloquean en orden y que el usuario puede abrir, consultar y marcar como completados.

## Decisiones del proyecto

| Tema | Decisión |
|---|---|
| Stack | Vite + React + TypeScript |
| Hosting | GitHub Pages, desplegado con GitHub Actions |
| Progreso | `localStorage` del navegador, sin login ni backend. Sin export ni import |
| Contenido | `docs/NaveLoyalty.xlsx` es la **fuente de verdad**. Un script lo convierte en JSON |
| Estilo | Inspirado en Salesforce (paleta azul tipo SLDS, tono Trailhead). **Sin logos ni marcas oficiales de Salesforce** |
| Idioma | Interfaz en español. Código, nombres de archivo e identificadores en inglés |

## Fuente de contenido: `docs/NaveLoyalty.xlsx`

**Hoja `Path de aprendizaje`**: columnas `Id | Fase | Prioridad | Tema | Descripción | Enlace | Tipo`.
- `Id`: entero único y estable. **Es la clave del progreso en localStorage**: no renumerar ni reutilizar Ids.
- `Fase`: agrupa los temas. El orden de las fases es el de su primera aparición en el Excel:
  Fundamentos Core → Loyalty Management → APIs e integración Loyalty → Entorno Loyalty → Desarrollo técnico → Desarrollo técnico avanzado.
- `Prioridad`: `Básico`, `Obligatorio`, `Recomendado`, `Opcional`. `Opcional` marca la parte extra del path: no cuenta para el 100% y suma hasta el 150%. Las cajas opcionales llevan borde discontinuo.
- `Tipo`: `Módulo`, `Proyecto`, `Documentación`. Se muestra como icono o etiqueta.
- `Enlace`: puede estar vacío, contener **varias URLs separadas por saltos de línea** o el texto `hoja 2`. `hoja 2` significa que el tema tiene subtareas en la hoja `Laboratorio Postman`.

**Hoja `Laboratorio Postman`**: columnas `Paso | Bloque | Tarea | Documentación`. Son las subtareas del tema `Laboratorio Postman` (Id 23). Se muestran como una checklist dentro de la caja de ese tema. Cada subtarea tiene su propio estado de progreso.

### Conversión Excel → JSON

- Script: `scripts/import-excel.ts`, con `npm run import`. Usa la librería `xlsx` (SheetJS) o `exceljs`. No uses Python.
- Salida: `src/data/roadmap.json`, generado y versionado en el repo. **No editarlo a mano**: se cambia el Excel y se vuelve a ejecutar el script.
- El script debe:
  - leer el Excel como UTF-8 sin romper tildes ni ñ;
  - recortar espacios y separar los enlaces en un array, sin entradas vacías;
  - resolver `hoja 2` en `subtasks[]`;
  - validar los datos (Ids únicos, prioridad y tipo dentro de los valores conocidos, URLs válidas) y fallar con un mensaje claro si algo no cuadra.
- Forma orientativa del JSON:

```ts
type Priority = 'basic' | 'required' | 'recommended' | 'optional';
type ItemType = 'module' | 'project' | 'docs';

interface Roadmap {
  phases: { id: string; title: string; topics: Topic[] }[];
}
interface Topic {
  id: number;            // Id del Excel
  title: string;
  description: string;
  priority: Priority;
  type: ItemType;
  links: string[];
  subtasksSource?: string; // nombre de la hoja referenciada, p. ej. "Laboratorio Postman"
  subtasks?: { id: string; step: number; block: string; title: string; links: string[] }[]; // id: "23.1", "23.2"…
}
```
- La lógica de parseo es pura y vive en `scripts/lib/parse-roadmap.ts` (testeada). `scripts/import-excel.ts` solo lee el Excel con ExcelJS y escribe el JSON.
- Una referencia a otra hoja puede escribirse como `hoja N` (posición, empezando en 1) o con el nombre exacto de la hoja.
- `exceljs` es una dependencia solo de desarrollo y se usa en local sobre el Excel del repo. Sus avisos de `npm audit` no afectan a la web publicada.

## Funcionalidad de la web

- **Fases como franjas de fondo**: cada fase es una franja a lo ancho de la página con el color de la fase (`phaseColor` en `src/lib/roadmap.ts`) y su título como texto. **Las fases no son cajas.**
- **Camino**: una línea central del color de la fase. Los temas alternan a izquierda y derecha, uno por fila, con un punto en la línea y un número de orden. Layout en CSS puro, sin SVG ni medidas. En móvil el camino pasa a la izquierda.
- **Desbloqueo secuencial** en el orden del Excel. Cada tema tiene uno de tres estados:
  - `done`: completado;
  - `current`: el primer tema pendiente, el único que se puede completar;
  - `locked`: el resto de pendientes.
- **Caja desplegable** (acordeón, una abierta a la vez):
  - la cabecera muestra el número, el título, el tipo y el estado;
  - al abrirla, dentro de la propia caja, aparecen la descripción, los enlaces, la checklist de subtareas y las acciones. No hay panel lateral.
- **Acciones según el estado**. Solo hay dos estados de progreso, pendiente y completado:
  - `current`: **Completar**, que además abre el siguiente tema;
  - `locked`: **Avanzar hasta aquí**, que completa todos los temas anteriores y deja este como `current`;
  - `done`: **Marcar como pendiente**.
- **Parte principal y extras**: las fases en las que todos los temas son `Opcional` son "Extra" y van después de un hito, "Fin del path principal · 100%".
- **Progreso total de 0 a 150%**: la parte no opcional pesa 100 y la opcional 50. La barra es fija arriba, con una marca en el 100%. Al lado hay un botón para reiniciar el progreso.
- **Persistencia**:
  - `localStorage` con la clave `loyalty-path:progress:v1` y el formato `{ [topicOrSubtaskId]: 'done' }`;
  - los Ids que ya no existen y los estados antiguos se ignoran;
  - completar un tema completa sus subtareas, y marcar todas las subtareas completa el tema.

## Estructura prevista

```
docs/NaveLoyalty.xlsx        # fuente de verdad del contenido
scripts/import-excel.ts      # Excel → src/data/roadmap.json
scripts/lib/parse-roadmap.ts # parseo y validación (lógica pura, con tests)
src/
  data/roadmap.json          # generado, no editar a mano
  types.ts
  lib/progress.ts            # lógica pura de progreso: persistir, completar/avanzar, desbloqueo, % de 0 a 150
  lib/roadmap.ts             # datos cargados, orden del path, colores de fase, temas core/extra, etiquetas
  hooks/useProgress.tsx      # ProgressProvider (context) + hook useProgress
  components/                # PhaseBand (franja de fase), TopicCard (caja desplegable), OverallProgress, Icons
  styles/global.css          # tokens de diseño (custom properties) y estilos
.github/workflows/deploy.yml # build y deploy a GitHub Pages
```

## Comandos

```
npm install
npm run import     # regenera src/data/roadmap.json desde el Excel
npm run dev        # servidor de desarrollo
npm run build      # build de producción en dist/
npm run lint
npm run test       # Vitest: parser del Excel y lógica de progreso
```

- Si `vite` o `vitest` fallan con "Cannot find native binding" (Rolldown), es el bug de npm con dependencias opcionales: borra `node_modules` y `package-lock.json` y vuelve a ejecutar `npm install`.
- GitHub Pages: en la configuración del repositorio, en *Settings → Pages → Source*, hay que elegir **GitHub Actions**. Cada push a `main` ejecuta lint, tests, build y deploy.

## Convenciones

- TypeScript estricto. Componentes funcionales con hooks y sin librerías de estado global: basta con un context para el progreso.
- CSS Modules o CSS plano con variables de diseño (custom properties). No hace falta Tailwind ni una librería de UI pesada.
- El camino y los conectores se dibujan con CSS (pseudo-elementos). No uses librerías de grafos.
- Para GitHub Pages, configura `base` en `vite.config.ts` con el nombre del repositorio.
- Accesibilidad:
  - la cabecera de cada caja es un `button` con `aria-expanded` y `aria-controls`;
  - el contraste es AA;
  - el estado no se comunica solo con el color.
- Paleta base: azul `#0176D3`, azul oscuro `#032D60`, fondo `#F3F3F3`, verde de completado `#2E844A` y dorado de extras `#DD7A01`. Los colores de fase deben tener contraste AA con texto blanco.
- Tests:
  - el import del Excel tiene tests (enlaces múltiples, `hoja 2`, celdas vacías);
  - la lógica de progreso (`src/lib/progress.ts`) tiene tests (persistencia, Ids huérfanos, desbloqueo, avanzar hasta aquí, subtareas y % de 0 a 150).
