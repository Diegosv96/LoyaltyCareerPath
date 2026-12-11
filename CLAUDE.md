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
  Fundamentos Core → Loyalty Management → APIs e integración Loyalty → Entorno Loyalty → Developer → Developer Pro.
- `Prioridad`: `Básico`, `Obligatorio`, `Recomendado`, `Opcional`.
  - `Opcional` marca la parte extra del path.
  - `Recomendado` no bloquea el avance y el camino de puntos no pasa por él. Puede estar en la parte principal o en la extra.
  - Los temas de la parte principal (Recomendados incluidos) cuentan para el 100% y los de la parte extra suman hasta el 150%.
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
- **Temas que comparten enlace** (normalmente una celda de "Enlace" combinada en el Excel) se unen en una sola caja (`groupSharedLinks`):
  - solo se unen si son consecutivos y de la misma fase;
  - cada tema original pasa a ser un paso, con su título y descripción;
  - la caja conserva el Id del primer tema;
  - el título sale del enlace de Trailhead (`titleFromLink`).
- `exceljs` es una dependencia solo de desarrollo y se usa en local sobre el Excel del repo. Sus avisos de `npm audit` no afectan a la web publicada.

## Funcionalidad de la web

Principio: **intuitiva y sin textos explicativos**. No hay leyendas, contadores tipo "3 de 7" ni descripciones del funcionamiento.

- **Cabecera**: título e ilustración de fidelización (SVG propio, `Illustrations.tsx`).
- **Barra fija**: solo la barra de progreso con el porcentaje y un botón para reiniciar.
- **Fases como franjas de fondo**: cada fase es una franja a lo ancho de la página con su color (`phaseColor`), un icono temático (`PhaseIcon`) y una marca de agua. **Las fases no son cajas.**
- **Camino sinuoso con flechas**:
  - las cajas se reparten en 4 carriles (`path__item--lane-N`);
  - `RoadPath` dibuja en un SVG un **camino de puntos** (círculos a distancia constante, sin flechas): una única onda suave que une el centro de cada caja con el de la siguiente: sale por el centro inferior y entra por el centro superior. Los puntos que caen bajo una caja no se dibujan. Orden: temas principales → hito → extras → meta. La geometría es pura y está en `src/lib/trail.ts` (con tests);
  - los nodos se marcan con `data-node` y se miden con `ResizeObserver`;
  - en el tramo ya recorrido los puntos van rellenos del color de la fase y en el pendiente, blancos con borde de color;
  - en móvil (≤ 760px) las cajas van en una columna, en orden, y el camino de puntos no se muestra.
- **Desbloqueo secuencial** en el orden del Excel (`topicStates` en `progress.ts`). Cada tema tiene uno de tres estados:
  - `done`: completado;
  - `current`: pendiente y desbloqueado, con el icono de play. Están desbloqueados los temas cuyos anteriores que bloquean están todos completados;
  - `locked`: pendiente y por detrás de un tema que bloquea sin completar.
- **Temas Recomendados** (`isBlocking` devuelve false):
  - se desbloquean al completar el tema anterior, pero no bloquean a los siguientes. Al completar el tema anterior a un Recomendado se desbloquean dos: el Recomendado y el siguiente;
  - siguen disponibles aunque se avance sin hacerlos;
  - el camino de puntos los salta;
  - al completar un tema se abre el siguiente paso del camino, que es el primer tema pendiente que no es Recomendado.
- **Caja desplegable** (acordeón, una abierta a la vez): el detalle se abre en la propia caja, sin panel lateral.
- **Prioridad visible**: cada caja lleva una pestaña en el borde superior (`.priority` + `PriorityIcon`) con icono y color: Básico (gris azulado, bloques), Obligatorio (amarillo, estrella), Recomendado (verde, pulgar), Opcional (blanca discontinua, +).
- **Títulos de enlaces**: `describeLink` (`src/lib/roadmap.ts`) deriva el título del enlace; para URLs sin slug legible o con un nombre poco claro se usa `KNOWN_TITLES` (p. ej. la extensión de Chrome → "Salesforce Inspector", `starting_force_com` → "Starting Salesforce", el artículo de Medium sobre OAuth → "Understanding Salesforce OAuth 2.0", la ayuda de Salesforce `remoteaccess_oauth_flows` → "OAuth Authorization Flows").
- **Acciones**:
  - **Completar**: solo en temas `current` sin pasos. Abre el siguiente paso del camino.
  - **Avanzar hasta aquí**: en temas `locked`, tras confirmar en un diálogo modal. Completa todos los temas anteriores, Recomendados incluidos.
  - **Marcar como pendiente**: en temas `done` sin pasos.
  - **Reiniciar**: también pide confirmación en un modal.
- **Pasos**:
  - van en orden: solo se puede marcar el siguiente y solo se puede desmarcar el último marcado (`canToggleSubtask`);
  - un tema con pasos se completa al marcarlos todos, y desmarcar el último paso lo vuelve a dejar pendiente.
- **Parte principal y extras**: las fases con algún tema `Opcional` y ninguno `Básico` ni `Obligatorio` son "Extra" (`isExtraPhase`). Pueden incluir temas `Recomendado`. Sus cajas llevan borde discontinuo (`topic--extra`). Estas fases van después del hito "Loyalty Pro". Al final hay un trofeo, el hito "Loyalty Master". Los hitos y la felicitación no muestran porcentaje.
- **Progreso de 0 a 150%**: la parte principal pesa 100 (`coreTopics`) y la extra 50 (`extraTopics`). Los Recomendados cuentan en la parte en la que están.
- **Hitos** (`milestoneReached`): "Loyalty Pro" y "Loyalty Master" se alcanzan al completar los temas por los que pasa el camino, es decir, sin contar los Recomendados, aunque el porcentaje no llegue al 100% o al 150%. Alcanzarlos no completa nada.
- **Felicitación**: al alcanzar cada hito (no al cargar la página) se abre un modal con confeti y trofeo.
- **Persistencia**:
  - `localStorage` con la clave `loyalty-path:progress:v1` y el formato `{ [topicOrSubtaskId]: 'done' }`;
  - los Ids que ya no existen se ignoran.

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
  components/                # PhaseBand, TopicCard, RoadPath, OverallProgress, Modal (+ConfirmDialog), Celebration, Illustrations, Icons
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
- El camino se dibuja con un SVG propio (`RoadPath`). No uses librerías de grafos ni de animación.
- Los diálogos usan `<dialog>` nativo con `showModal()` (componente `Modal`).
- Para GitHub Pages, configura `base` en `vite.config.ts` con el nombre del repositorio.
- Accesibilidad:
  - la cabecera de cada caja es un `button` con `aria-expanded` y `aria-controls`;
  - el contraste es AA;
  - el estado no se comunica solo con el color.
- Paleta base: azul `#0176D3`, azul oscuro `#032D60`, fondo `#F3F3F3`, verde de completado `#2E844A` y dorado de extras `#DD7A01`. Los colores de fase deben tener contraste AA con texto blanco.
- Tests:
  - el import del Excel tiene tests (enlaces múltiples, `hoja 2`, celdas vacías);
  - la lógica de progreso (`src/lib/progress.ts`) tiene tests (persistencia, Ids huérfanos, desbloqueo, avanzar hasta aquí, subtareas y % de 0 a 150).
