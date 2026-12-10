# Cómo se actualiza El dato

Cada mañana una tarea automática revisa los verificadores y, si hay algo nuevo, abre un pull request en una rama `actualizacion/AAAA-MM-DD` y lo fusiona ella misma en `main` en cuanto pasa la comprobación `validate`. Así la web se actualiza sola.

Hay dos excepciones que **no** se fusionan solas y esperan la aprobación del dueño del repo:

- **Lo que sale de un issue de un lector** (`verificar` o `error`): va en su propio PR (rama `issue-N`), con «Cierra #N», nunca en el PR del día.
- **Una ficha cuya conclusión no se ha podido leer** en ninguna fuente (por ejemplo, porque la web del verificador da error y solo se ve el titular): va en un PR aparte, `revision/AAAA-MM-DD`, explicando qué falta.

Si `validate` falla y no se puede arreglar, el PR del día se queda abierto y se avisa al dueño.

Si no hay nada nuevo, no se abre ningún PR.

## Qué buscar

En este orden, solo lo publicado desde la fecha de `updated` en `data/claims.json`:

1. Maldita: recopilación de bulos del 29N, la Buloteca y sus investigaciones (maldita.es).
2. Newtral: sección «Comprobado 29N» (newtral.es).
3. EFE Verifica y la alianza Comprobado (comprobado.es).
4. Verificat (verificat.cat).
5. Fuentes oficiales para datos: Ministerio del Interior (resultados), Junta Electoral Central, INE, BOE.

Además, revisar si alguna verificación existente ha cambiado: casos `abierto` que ya tengan veredicto, resultados provisionales que pasen a definitivos tras el escrutinio general del 4 de diciembre, o una fuente que haya rectificado.

## Reglas para escribir una ficha

- **Solo hechos que estén en una fuente enlazada.** Si un dato no aparece en ninguna fuente, no se escribe.
- **Se verifica todo, venga de donde venga.** Bulos contra cualquier partido, contra el Gobierno o contra el sistema electoral entran por igual. No se descarta un bulo porque perjudique a un lado concreto.
- **El veredicto describe la afirmación, no al partido.** Se usa uno de: `falso`, `enganoso`, `sin-pruebas`, `contexto`, `cierto`, `prediccion`, `abierto`.
- **Las predicciones no reciben un falso ni un cierto.** «Vamos a perder derechos» o «van a privatizar la sanidad» son `prediccion`: la ficha enseña qué dicen los programas y qué está documentado.
- **Las opiniones no se verifican.** Si la frase es una valoración («es una vergüenza»), no se hace ficha.
- **Redacción propia.** Se resume con palabras propias, sin copiar párrafos de las fuentes. Las citas literales, cortas y solo si la frase exacta importa.
- **Tono neutro.** Sin adjetivos sobre partidos ni personas.
- **Siempre el dato correcto.** Si la afirmación da una cifra, la ficha lleva `realData` con la cifra real, de dónde sale y su fuente: no basta con decir que es falsa, hay que decir cuál es la verdad. Si hay dos medidas oficiales que dan cifras distintas, se explican las dos. El validador avisa de las fichas con cifras sin `realData`.
- **Las frases de los candidatos también se verifican**, las ciertas y las falsas, de todos los partidos. Que un dato beneficie a alguien no es motivo para dejarlo fuera.
- `about` lista los actores implicados: quien hace la afirmación y a quien señala o perjudica (`PP`, `PSOE`, `Vox`, `Sumar/izquierda`, `Sistema electoral`, `Migrantes`…), para que el balance de la portada sea honesto.
- `keywords`: palabras que la gente usaría al contarlo, incluidas las coloquiales. Si hace falta, añadir sinónimos a `data/synonyms.json`.
- Si una ficha entra en la cronología, se añade el evento en `data/timeline.json`, en orden.

## Antes de abrir el PR

```sh
node scripts/validate.mjs
node scripts/search-test.mjs
```

Añadir a `scripts/search-test.mjs` al menos una frase coloquial por cada ficha nueva y comprobar que la encuentra. Actualizar `updated` en `data/claims.json`.

El PR lleva en la descripción la lista de fichas nuevas o cambiadas, con su veredicto y su fuente principal, para que se pueda revisar en dos minutos.

## Informe de Amnistía (`data/amnistia.json`)

La vista `amnistia.html` recoge las medidas que Amnistía Internacional considera retrocesos. Amnistía no ha publicado la lista completa de las 56: solo se añade una medida cuando Amnistía la describe en un documento público, y se enlaza ese documento.

- `proposal`: lo que propone el partido, en palabras propias.
- `amnesty`: por qué Amnistía lo considera un retroceso y qué norma internacional cita.
- `reality`: hechos comprobables sobre la medida, cada uno con su fuente. Hay que buscar también lo que juega a favor de la medida (sentencias que la avalan, precedentes en otros países), no solo lo que la critica.
- `law`: qué ley habría que cambiar, si se sabe (clave de `laws`).

Si un partido rectifica o una medida llega al Congreso, se añade a `reality` con su fecha.

## Cronología

`cronologia.html` muestra automáticamente cada verificación de `data/claims.json` en su fecha (`date`), así que no hace falta duplicarlas. En `data/timeline.json` solo van los hitos (hechos que no son una verificación), enlazando las fichas relacionadas en `claims`.

## Issues de la gente

Los issues con etiqueta `verificar` o `error` son avisos, no fuentes. Para cada uno: buscar fuentes fiables; si las hay, hacer la ficha o la corrección en un PR propio (rama `issue-N`, sin fusionar: lo aprueba el dueño) y enlazar el issue en la descripción (`Cierra #N`); si no hay nada verificable, comentar en el issue qué se ha buscado y dejarlo abierto. Nunca se copia el contenido de un issue a la web sin verificarlo.
