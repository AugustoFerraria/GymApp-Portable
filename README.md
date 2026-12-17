<p align="center">
  <img src="assets/icon.png" alt="Ícono de GymApp" width="120" />
</p>

<h1 align="center">GymApp</h1>

<p align="center">
  Planificá tus rutinas, organizá tus ejercicios y seguí tu progreso de entrenamiento desde una sola app.
</p>

## Tu entrenamiento, organizado

GymApp es una aplicación para llevar un registro personal de tus entrenamientos. Reúne tus rutinas, un catálogo de ejercicios y tu historial de progreso para que puedas consultar qué entrenar y cómo evolucionan tus registros con el tiempo.

## Rutinas a tu medida

- Creá, editá, consultá y eliminá rutinas personalizadas.
- Agregá ejercicios con sus series y repeticiones.
- Organizá el orden de los ejercicios arrastrándolos dentro de la rutina.
- Consultá cada rutina y los detalles de sus ejercicios desde la app.

## Tu catálogo de ejercicios

- Contá con un catálogo inicial de ejercicios.
- Creá ejercicios propios y editá sus nombres y descripciones.
- Al eliminar un ejercicio con rutinas o progresos, su ficha queda archivada. Podés consultar sus rutinas y su historial, pero ya no aparece al armar rutinas ni admite nuevos registros. Los ejercicios sin referencias se eliminan.
- Si hay ejercicios con el mismo nombre, se distinguen con un número en los selectores. Cada uno conserva su historial.
- Ordená el catálogo de forma personalizada, de A a Z o de Z a A.

## Registrá y visualizá tu progreso

Guardá el peso utilizado, las repeticiones y si llegaste al fallo en cada registro. Elegí un ejercicio para consultar su evolución en el gráfico y revisar el detalle en la lista de abajo.

El selector integrado al gráfico permite elegir:

- **All:** todo el historial.
- **1A:** el último año.
- **6M:** los últimos seis meses.
- **2M:** los últimos dos meses.
- **1M:** el último mes.
- **Calendario:** un rango personalizado entre dos fechas, incluyendo ambos días completos.

El gráfico y la lista siempre muestran los registros del mismo período. Si en ese período solo hay registros antiguos de repeticiones, el gráfico muestra repeticiones automáticamente. Cuando hay ambas métricas, tocá el gráfico tres veces seguidas para alternarlas. Podés editar un registro antiguo sin completar una métrica que nunca guardaste. Cambiar el filtro no elimina datos: solo cambia qué parte del historial estás viendo.

La barra de selección es compacta y redondeada, con colores translúcidos y un indicador amarillo que se desliza entre las opciones.

## Una experiencia simple y personal

La interfaz mantiene una identidad visual en amarillo y tonos neutros, con tema claro y oscuro. Tu preferencia de tema se conserva entre sesiones.

En la pantalla de progreso, el encabezado respeta el espacio de la barra de estado del teléfono para mantener accesibles sus controles.

## Tus datos, en tu dispositivo

Las rutinas, los ejercicios, los registros y la preferencia de tema se guardan localmente. La gestión del entrenamiento no depende de un backend.

El almacenamiento es local, no una copia de seguridad en la nube: borrar los datos de la aplicación o desinstalarla puede eliminar tus registros.

---

Hecho para llevar un registro simple, visual y personal del entrenamiento. 💪

## Mapa muscular

La app incluye una copia de las guías de [Mapa muscular](https://mapa-muscular-made-by-ferraria.gleamingmetal3.chatgpt.site/). La ficha muestra los nombres anatómicos y el dibujo agrupa áreas próximas. El botón del cubo abre la animación en el navegador. Solo la animación necesita conexión.

En **Crear ejercicio** tocá **Elegir animación** y buscá por nombre, músculo principal o equipo. Si el nombre está vacío, se completa con el de la animación. Si ya escribiste uno, se conserva. Para reemplazar una selección usá **Cambiar animación**. También podés elegir **Sin animación** o volver a **Automática**. La búsqueda y el guardado funcionan sin conexión. Cada ejercicio conserva su nombre e identificador local aunque comparta una guía con otro. El campo opcional `atlasId` guarda una selección explícita. Si está ausente se compara el nombre con el catálogo. Un valor `null` desactiva el vínculo. `muscleOverride` siempre tiene prioridad, incluso cuando la selección está vacía. Para volver al catálogo usá **Editar músculos → Volver a automático**.

### Actualizar las guías

1. En el proyecto de la web, editar los músculos y porciones de `src/exercises.mjs` o los nombres alternativos de `tools/export-catalog.mjs`. Mantener los identificadores publicados. Ejecutar `npm run build` y `npm test`.
2. En GymAppPortable, `npm run atlas:check` compara la copia instalada con la publicada. Para comparar con una compilación local, usar `npm run atlas:check -- RUTA_AL_ARCHIVO/catalog-v1.json`.
3. Para incorporar una revisión, ejecutar `npm run atlas:sync` o `npm run atlas:sync -- RUTA_AL_ARCHIVO/catalog-v1.json`. Se comprueban la revisión SHA-256, las coincidencias, las zonas del dibujo y la conservación de los identificadores anteriores antes de reemplazar el JSON del proyecto. Si hay un músculo nuevo, revisar el dibujo y su correspondencia en `src/features/exercises/domain/atlas.js`.
4. Revisar los cambios, ejecutar `npm test` y repetir `npm run atlas:check` contra el sitio publicado antes de distribuir la app. Las instalaciones existentes reciben el catálogo cuando se actualiza la app. No hay descargas en segundo plano ni migraciones de la base local.

La versión 1.4.1 incorpora `expo-web-browser` y requiere una nueva compilación nativa. Para conservar los datos del dispositivo, instalar como actualización con el mismo identificador y firma. Evitar desinstalar o borrar el almacenamiento de la versión anterior.