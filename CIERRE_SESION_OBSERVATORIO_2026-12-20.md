# Cierre de sesión: Publicación v4.0 e integración en el Observatorio

Fecha: 20 de diciembre de 2026, America/New_York.

## Estado vigente al cierre

- **Sitio publicado:** https://rinconcd67.github.io/observatorio-ia-educacion-empresa/
- **Repositorio:** https://github.com/rinconcd67/observatorio-ia-educacion-empresa
- **`main` remoto tras la integración de la obra (PR #130):** `9eb5c53`
- **Obra incorporada:** *Tabla periódica de la IA en la docencia e investigación universitaria: guía pedagógica abierta desde la neuroeducación* (v4.0, 57 páginas, CC BY 4.0)
- **DOI de la versión v4.0 (Zenodo):** https://doi.org/10.5281/zenodo.25438849
- **Concept DOI permanente (Zenodo):** https://doi.org/10.5281/zenodo.25438848
- **Página pública en Zenodo:** https://zenodo.org/records/25438849
- **Ficha en español:** https://rinconcd67.github.io/observatorio-ia-educacion-empresa/biblioteca/tabla-periodica-ia-universidad-2026/
- **Ficha en inglés:** https://rinconcd67.github.io/observatorio-ia-educacion-empresa/en/library/tabla-periodica-ia-universidad-2026/
- **ORCID:** `0009-0003-2112-3851`

## 1. Publicación oficial en Zenodo (CC BY 4.0)

Se reservó el DOI `10.5281/zenodo.25438849`, se incorporó directamente en el PDF, en `CITATION.cff` y en los materiales de difusión, y se publicaron los cinco archivos verificados byte a byte (tamaño y suma MD5 coincidentes):

| Archivo | Tamaño (bytes) | MD5 verificado |
|---|---:|---|
| `guia_pedagogica_tabla_periodica_ia_v4.pdf` | 7.233.861 | `3b397c5ac43cc1f44bfc2e922e8e97e5` |
| `tabla_periodica_ia_universidad_v4.pdf` | 497.064 | `129f6055c67dc1814047ea2f8e64dc12` |
| `tabla_periodica_ia_universidad_v4.png` | 860.260 | `5541c72f84cac28ae728be72eee14066` |
| `CITATION.cff` | 2.055 | `04c9fa22ddc0710a543b5487b230bf67` |
| `SHA256SUMS.txt` | 2.006 | `78bcdf306645cb364090bce28d5cc6f9` |

Metadatos depositados: `Publication / Book`, idioma español (`spa`), versión `4.0`, licencia `cc-by-4.0`, fecha `2026-12-20`, autor `Rincón Godoy, César David` (`Broward International University`, ORCID `0009-0003-2112-3851`), `25` palabras clave y obras relacionadas `10.5281/zenodo.24140001` (*isSupplementTo*) y `10.5281/zenodo.18651594` (*references*).

## 2. Integración en el Observatorio (PR #130, merge `9eb5c53`)

- **`data/processed/library.json`:** ficha bilingüe ES/EN (`tabla-periodica-ia-universidad-2026`, `review_scope: full_text`, `document_type: book`, `65` obras curadas totales).
- **`data/processed/editorial-news.json`:** destaque editorial activo en ES y EN en portada y banner, enlazado a la ficha y al DOI.
- **`config/library-sources.json`:** incorporación de `zenodo.org` y `doi.org` a `allowed_hosts`.
- **`dashboard/index.html`, `dashboard/en/index.html` y boletín semanal:** artefactos regenerados automáticamente (`184` páginas editoriales, `186` URLs en `sitemap.xml`).
- **`test/newsletter.test.mjs`:** actualización de dos aserciones para comprobar dinámicamente la incorporación más reciente de la Biblioteca en lugar de fijar `CEPAL`.
- **`reports/library-review.json`:** validación offline actualizada (`65 fichas; 0 problemas editoriales`).

### Verificación en vivo (`HTTP 200`)

- Portada del Observatorio: `200 OK` (con referencia a la obra y DOI).
- Biblioteca (`/biblioteca/`): `200 OK` (n.º 1 en «Recién incorporados»).
- Ficha en español: `200 OK` (con DOI `10.5281/zenodo.25438849`).
- Ficha en inglés: `200 OK` (con DOI `10.5281/zenodo.25438849`).
- Check obligatorio `validate` en GitHub Actions: `1/1` aprobado.

## 3. Difusión en redes sociales (completada el 2026-12-20)

- **LinkedIn:** publicación principal ajustada a `2.315` caracteres (sin Markdown crudo), primer comentario con enlaces separados a Zenodo y Observatorio (`713` caracteres) y carrusel PDF de 8 láminas (`1080 × 1080 px`) con enlaces clicables separados en la lámina 8.
- **X:** kit de publicación única (`258/280`) e hilo de 6 tuits (todos `<= 271/280` caracteres ponderados) con póster PNG en fondo claro y enlaces separados.
- **Instagram:** carrusel exportado en 8 PNG individuales (`1080 × 1080 px`), pie de foto de `1.506/2.200` caracteres, texto breve para Historia (`215` caracteres) y enlaces separados para bio y stickers de enlace.
