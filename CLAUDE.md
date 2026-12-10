# LoyaltyCareerPath

Web estática que muestra un **path de aprendizaje de Salesforce Loyalty Management** como un roadmap interactivo, al estilo de https://roadmap.sh/devops: un camino vertical de fases con cajas (temas) que el usuario puede abrir, consultar y marcar como completadas.

## Decisiones del proyecto

| Tema | Decisión |
|---|---|
| Stack | Vite + React + TypeScript |
| Hosting | GitHub Pages, desplegado con GitHub Actions |
| Progreso | `localStorage` del navegador, sin login ni backend. Con export/import a JSON |
| Contenido | `docs/NaveLoyalty.xlsx` es la **fuente de verdad**. Un script lo convierte en JSON |
| Estilo | Inspirado en Salesforce (paleta azul tipo SLDS, tono Trailhead). **Sin logos ni marcas oficiales de Salesforce** |
| Idioma | Interfaz en español. Código, nombres de archivo e identificadores en inglés |

## Fuente de contenido: `docs/NaveLoyalty.xlsx`

**Hoja `Path de aprendizaje`**: columnas `Id | Fase | Prioridad | Tema | Descripción | Enlace | Tipo`.
- `Id`: entero único y estable. **Es la clave del progreso en localStorage**: no renumerar ni reutilizar Ids.
- `Fase`: agrupa los temas. El orden de las fases es el de su primera aparición en el Excel:
  Fundamentos Core → Loyalty Management → APIs e integración Loyalty → Entorno Loyalty → Desarrollo técnico → Desarrollo técnico avanzado.
- `Prioridad`: `Básico`, `Obligatorio`, `Recomendado`, `Opcional`. Define el color o estilo de la caja y la leyenda.
- `Tipo`: `Módulo`, `Proyecto`, `Documentación`. Se muestra como icono o etiqueta.
- `Enlace`: puede estar vacío, contener **varias URLs separadas por saltos de línea** o el texto `hoja 2`. `hoja 2` significa que el tema tiene subtareas en la hoja `Laboratorio Postman`.

**Hoja `Laboratorio Postman`**: columnas `Paso | Bloque | Tarea | Documentación`. Son las subtareas del tema `Laboratorio Postman` (Id 23). Se muestran como una checklist dentro del panel de ese tema. Cada subtarea tiene su propio estado de progreso.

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

- **Roadmap visual**: una línea central vertical con las fases como hitos. Los temas de cada fase son cajas que salen hacia izquierda y derecha, conectadas con líneas, como en roadmap.sh. En móvil pasa a una sola columna.
- **Cajas**: título, color según la prioridad, icono según el tipo y estado visual del progreso (pendiente, en curso, completado u omitido).
- **Panel de detalle**: un drawer lateral al hacer clic en una caja. Muestra la descripción, la prioridad, el tipo, los enlaces (abren en una pestaña nueva) y los botones de estado. Si el tema tiene subtareas, muestra la checklist.
- **Progreso**:
  - barra global y por fase;
  - filtros por prioridad, por ejemplo ocultar los temas opcionales;
  - botón para resetear el progreso;
  - export e import del progreso en un archivo JSON.
- **Leyenda** de prioridades y tipos.
- **Persistencia**: `localStorage`, con una clave versionada, por ejemplo `loyalty-path:progress:v1`, con el formato `{ [topicOrSubtaskId]: 'in-progress' | 'done' | 'skipped' }`. Los Ids que ya no existan en el roadmap se ignoran, sin dar error.

## Estructura prevista

```
docs/NaveLoyalty.xlsx        # fuente de verdad del contenido
scripts/import-excel.ts      # Excel → src/data/roadmap.json
scripts/lib/parse-roadmap.ts # parseo y validación (lógica pura, con tests)
src/
  data/roadmap.json          # generado, no editar a mano
  types.ts
  lib/progress.ts            # lógica pura de progreso: sanitizar, persistir, export/import, estadísticas
  lib/roadmap.ts             # datos cargados, etiquetas en español, helpers de enlaces
  hooks/useProgress.tsx      # ProgressProvider (context) + hook useProgress
  components/                # PhaseSection, TopicNode, DetailDrawer, ProgressBar, Toolbar (filtros, leyenda, acciones), Icons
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
- Las líneas y conectores del roadmap se dibujan con SVG o CSS. No uses librerías de grafos salvo que el layout lo exija.
- Para GitHub Pages, configura `base` en `vite.config.ts` con el nombre del repositorio.
- Accesibilidad:
  - las cajas son `button` navegables con el teclado;
  - el drawer se cierra con Esc;
  - el contraste es AA;
  - el estado no se comunica solo con el color.
- Paleta orientativa: azul `#0176D3`, azul oscuro `#032D60`, fondo `#F3F3F3`. Prioridades: Básico (gris azulado), Obligatorio (azul), Recomendado (verde), Opcional (gris claro o con borde discontinuo).
- Tests:
  - el import del Excel tiene tests (enlaces múltiples, `hoja 2`, celdas vacías);
  - la lógica de progreso (`src/lib/progress.ts`) tiene tests (persistencia, Ids huérfanos, import/export y subtareas).
- El layout de escritorio coloca los temas alternando izquierda y derecha en una grid de 3 columnas. El orden del DOM es el orden del Excel, que también es el orden de tabulación. Las conexiones se miden en `PhaseSection` con `ResizeObserver`. En móvil (`--layout: stack` a menos de 760px) no se dibujan.
