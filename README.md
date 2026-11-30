# ¿Y el dato?

Web para comprobar los bulos y afirmaciones sobre las elecciones generales del 29 de noviembre de 2026. Escribes lo que te han contado, como te lo contaron, y te enseña la verificación más parecida con sus fuentes.

- **Buscador coloquial**: «pasó algo con unas papeletas» encuentra las verificaciones sobre papeletas. Funciona sin servidor: normaliza el texto, aproxima raíces, expande sinónimos y tolera erratas (`assets/search.js`).
- **Cronología** del cierre del censo al escrutinio general, enlazada con las verificaciones.
- **Balance** de veredictos y de a quién señala cada afirmación.

## Estructura

```
index.html            página
assets/               estilos, buscador e interfaz
data/claims.json      verificaciones
data/timeline.json    cronología
data/synonyms.json    sinónimos del buscador
scripts/              validación de datos y pruebas del buscador
ACTUALIZAR.md         reglas para añadir verificaciones
```

## En local

```sh
python3 -m http.server
node scripts/validate.mjs && node scripts/search-test.mjs
```

## Publicación

GitHub Pages desde GitHub Actions (`.github/workflows/pages.yml`): cada push a `main` se valida y se publica. Los pull requests solo se validan.

## Actualización diaria

Cada mañana se abre un PR con las verificaciones nuevas, si las hay. Las reglas están en [ACTUALIZAR.md](ACTUALIZAR.md).

## Fuentes

Maldita, Newtral, EFE Verifica, Verificat y otros verificadores de la IFCN/EFCSN, programas electorales y datos oficiales. Cada ficha enlaza las suyas.
