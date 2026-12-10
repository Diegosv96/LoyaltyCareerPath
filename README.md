# Path de aprendizaje · Salesforce Loyalty Management

Roadmap interactivo, al estilo de [roadmap.sh](https://roadmap.sh), con el path de formación en Salesforce Loyalty Management. Cada fase es una franja de color y los temas se desbloquean en orden: se abren en la propia caja para ver los recursos (Trailhead, documentación, proyectos) y se marcan como completados. El path principal cuenta hasta el 100% y los extras opcionales suman hasta el 150%.

**Web:** https://diegosv96.github.io/LoyaltyCareerPath/

## Cómo funciona

- El contenido sale de [`docs/NaveLoyalty.xlsx`](docs/NaveLoyalty.xlsx):
  - la primera hoja es el path;
  - una celda de *Enlace* con `hoja 2` convierte la segunda hoja en la checklist de pasos de ese tema (Laboratorio Postman).
- El progreso se guarda en el `localStorage` del navegador.

## Actualizar el contenido

1. Edita `docs/NaveLoyalty.xlsx`.
2. Ejecuta `npm run import` para regenerar `src/data/roadmap.json`. Si el Excel tiene errores, el script los lista.
3. Haz commit y push a `main`: GitHub Actions publica la web.

> No cambies los `Id` de temas que ya existen: el progreso de cada usuario está ligado a ellos.

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:5173/LoyaltyCareerPath/
npm test
npm run lint
npm run build
```
