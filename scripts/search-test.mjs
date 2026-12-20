// Comprueba que frases coloquiales típicas encuentran la verificación correcta.
// Si añades verificaciones nuevas, añade aquí una o dos frases para ellas.
// Uso: node scripts/search-test.mjs

import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { Index } = require('../assets/search.js');
const read = (p) => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8'));

const index = new Index(read('data/claims.json').claims, read('data/synonyms.json').groups);

// [frase, id esperado, posición máxima aceptable]
const CASES = [
  ['el gobierno ha puesto 500 verificadores para cambiar los resultados', 'verificadores-500-resultados', 1],
  ['los fachas haciendo el saludo nazi celebrando que gano el pp', 'saludos-nazis-celebracion-29n', 1],
  ['la carta de gabilondo sobre que han acabado con sanchez', 'gabilondo-texto-sanchez', 1],
  ['feijoo ya dice que no va a hacer el millon de pisos', 'feijoo-millon-viviendas', 1],
  ['los recortes en sanidad en andalucia por eso no hay cita con el medico', 'andalucia-recortes-sanidad', 1],
  ['en andalucia tardan medio año en operarte', 'andalucia-recortes-sanidad', 2],
  ['rufian voto mal con los sobres cambiados', 'rufian-sobres-cambiados', 1],
  ['la web del ine no funciona', 'web-ine-caida', 1],
  ['el chaval de un saludo para pablo sobrado lleva las redes del pp', 'sobrado-redes-pp', 1],
  ['sanchez ya esta haciendo la mudanza de la moncloa', 'moncloa-cajas', 1],
  ['sanchez se va con 824 millones perdidos de fondos europeos', 'fondos-europeos-824-millones', 1],
  ['a begoña le dio un ataque de ansiedad porque ya no esta aforada', 'begona-gomez-ataque-panico', 1],
  ['marruecos dejo pasar a gente para votar al psoe en melilla', 'melilla-marruecos-frontera', 1],
  ['abascal dijo que si votas a vox estas de acuerdo con franco', 'abascal-votar-vox-franquismo', 1],
  ['sanchez deja la seguridad social con un agujero de 20000 millones', 'seguridad-social-agujero-20000', 1],
  ['vox dice que hablar canario es adoctrinamiento', 'vox-canarismos-adoctrinamiento', 1],
  ['españa pierde dinero de los fondos europeos', 'nextgen-627-millones', 1],
  ['ayuso va a hacer colegios nuevos', 'ayuso-31-millones-plazas', 1],
  ['pasó algo con unas papeletas', 'papeletas-tono', 6],
  ['las papeltas de otro color no valen', 'papeletas-tono', 2],
  ['hubo pucherazo', 'pucherazo-29n', 2],
  ['vox va a quitar el aborto', 'vox-aborto', 1],
  ['vamos a perder derechos', 'retroceso-derechos', 1],
  ['me han dicho que los muertos votan', 'tarjeta-censal-fallecido', 1],
  ['una encuesta francesa daba ganador al psoe', 'encuesta-le-monde', 2],
  ['feijoo va a recortar las pensiones', 'pp-programa-mordaza', 1],
  ['quién ha ganado las elecciones', 'mayoria-pp-vox', 1],
  ['lo de que deje el móvil en casa', 'movil-en-casa', 2],
  ['que pasa con la ley trans', 'pp-ley-trans', 1],
  ['indra cuenta los votos', 'ley-nietos-indra', 2],
  ['lo de los 56 derechos que quita vox', 'amnistia-57', 2],
  ['la censura de la bola negra', 'bola-negra-cines', 2],
  ['vox quita las ayudas al cine', 'bola-negra-ayudas', 2],
  ['le dieron una paliza a un gay en la sede de vox', 'agresion-bambu-29n', 1],
  ['paliza homofoba en pamplona', 'agresion-pamplona', 1],
  ['abascal dijo que las violaciones se triplicaron', 'violaciones-triplicado', 1],
  ['la hucha de las pensiones', 'hucha-pensiones-x3', 1],
  ['los extranjeros no cotizan', 'abascal-no-cotizan', 2],
  ['el pp condenado por organizacion criminal', 'colau-pp-organizacion', 1],
  ['los pisos estan un 76% mas caros', 'vivienda-76', 1],
  ['me han dicho que la inflación en españa es la más alta de europa', 'inflacion-mas-alta-europa', 2],
  ['van a privatizar la sanidad y lo publico', 'pp-vox-privatizar-publico', 2],
  ['pp y vox censuraron una pelicula de ninos por personajes lgtbi de toy story', 'lightyear-bezana', 2],
  ['feijoo ya esta deportando inmigrantes en ceuta', 'ceuta-deportacion-29n', 1],
  ['manos limpias reconoce que lo de begoña eran bulos', 'manos-limpias-begona-noticias-falsas', 1],
  ['el cis de tezanos fallo un monton', 'cis-peor-estimacion', 1],
  ['cuanta gente fue a votar', 'mayoria-pp-vox', 3],
  ['se han ido 150 marroquies de ceuta despues de las elecciones', 'ceuta-150-marroquies', 2],
  ['a sanchez le han dado un cargo en la onu', 'sanchez-onu-ods', 1],
  ['el del pp que dijo lo de las cunetas', 'cunetas-exconcejal-pp-fuerteventura', 1],
  ['oscar puente sigue okupando el piso del ministerio', 'puente-atico-oficial-239', 1],
  ['en melilla pagaban 75 euros por votar al psoe', 'melilla-compra-votos-75-euros', 1],
  ['si hubieran votado los nietos ganaba sanchez', 'nietos-163000-ganado-psoe', 1],
  ['me ha llegado un mapa con los resultados reales donde gana el psoe', 'mapa-verdaderos-resultados-psoe', 1],
  ['vox es el unico que ha subido en votos', 'solo-vox-crece-votos', 1],
  ['el pp va a echar al presidente de rtve por decreto', 'rtve-decreto-cese-presidente', 1],
  ['han desmantelado el campamento de migrantes de sol', 'videos-patriotas-sol-palma', 1],
  ['el psoe ha ganado un escaño con el voto cera', 'mayoria-pp-vox', 3],
  ['el video de la gente celebrando en colon con banderas de españa', 'celebracion-colon-banderas-29n', 1],
  ['iban a hacer un atentado falso a sanchez antes de las elecciones', 'atentado-falso-sanchez', 1],
  ['el concierto donde cantan ayuso borracha', 'ayuso-concierto-audio-manipulado', 1],
  ['el mapa de lo que votaron los jovenes', 'mapas-voto-por-grupos-29n', 1],
  ['abascal pide ser vicepresidente y el ministerio de trabajo', 'abascal-vicepresidencia-trabajo', 1],
  ['al final que ha pasado en asturias con frente amplio', 'mayoria-pp-vox', 3],
  ['feijoo dice que hay 14 millones de votos que quieren cambio', 'feijoo-14-millones-votos', 1],
  ['la junta electoral de melilla ha rechazado repetir las elecciones', 'melilla-compra-votos-75-euros', 2],
  ['feijoo dice que en melilla hubo mesas con el 98% de participacion', 'melilla-marruecos-frontera', 2],
  ['sanchez le deja a feijoo un agujero de 109000 millones en la seguridad social', 'seguridad-social-agujero-109000', 1],
  ['pp y vox van a recurrir lo de melilla a la junta electoral central', 'melilla-compra-votos-75-euros', 2],
  ['la foto de feijoo con sito miñanco', 'feijoo-sito-minanco-foto-ia', 1],
  ['si el psoe se abstiene vox se queda fuera del gobierno', 'abstencion-psoe-feijoo-sin-vox', 1],
  ['es verdad que en extremadura ya no se puede abortar', 'aborto-prohibido-extremadura', 1],
  ['el pp ha quitado del programa lo del millon de pisos', 'pp-borra-millon-viviendas', 1],
  ['por que no han proclamado todavia a los diputados', 'mayoria-pp-vox', 2],
  ['sanchez se ha pirado a republica dominicana con begoña', 'sanchez-huido-republica-dominicana', 1],
  ['delcy le pide a sanchez que le devuelva el oro', 'delcy-oro-sanchez-el-espanol', 1],
  ['lo que dijo emilio delgado de los hombres heteros', 'emilio-delgado-hombres-heterosexuales', 1],
  ['el video del desfile nazi en malaga', 'desfile-nazi-malaga-villena', 1],
  ['la foto de feijoo con los narcos de fariña', 'feijoo-sito-minanco-foto-ia', 1],
  ['que han dicho los letrados de la junta electoral central de melilla', 'melilla-compra-votos-75-euros', 2],
  ['el video de los jovenes marroquies que cobraron 50 euros por votar al psoe en melilla', 'melilla-video-ia-marroquies-50-euros', 2],
  ['pp y vox quitan el impuesto de las bolsas de plastico en andalucia', 'andalucia-impuestos-ambientales', 1],
  ['la junta electoral central ha dicho que no se repiten las elecciones en melilla', 'melilla-compra-votos-75-euros', 2],
  ['vox dice que el voto del extranjero del psoe se ha duplicado y que es un pucherazo', 'vox-voto-exterior-psoe-fraude', 2],
  ['la junta electoral ha tumbado los recursos de vox del voto exterior', 'vox-voto-exterior-psoe-fraude', 3],
  ['cuando proclaman a los diputados electos', 'mayoria-pp-vox', 3],
  ['la cuenta que dijo lo de la agresion homofoba en bambu ha pedido perdon', 'agresion-bambu-29n', 2],
  ['han echado a intxaurrondo de la tele y la cambian por joaquin prat', 'intxaurrondo-despedida-rtve', 1],
  ['el video de la playa de ceuta limpia despues de 10 dias de gobierno de pp y vox', 'ceuta-playa-ribera-10-dias-pp-vox', 1],
  ['hay 10 millones de extranjeros y solo cotizan 3 y pico', 'extranjeros-10-millones-cotizan', 1],
  ['sanchez y feijoo se han reunido en la moncloa para el traspaso', 'sanchez-huido-republica-dominicana', 3],
  ['han condenado a vox a pagar 54000 euros a intxaurrondo', 'vox-condenado-intxaurrondo-54000', 1],
  ['vox ha recurrido al supremo lo de melilla', 'melilla-compra-votos-75-euros', 2],
  ['con la sentencia de kitchen han condenado al pp', 'colau-pp-organizacion', 1],
  ['han votado dos millones de extranjeros al psoe', 'extranjeros-dos-millones-votan-psoe', 1],
  ['el pnv ya no hace cordon sanitario a vox', 'pnv-cordon-sanitario-vox-superado', 1],
  ['vox dice que no ha pedido ningun ministerio y que no entra si manda el ppe', 'vox-ppe-gobierno-feijoo-ministerios', 1],
  ['los del psoe de melilla ya tienen las credenciales', 'melilla-compra-votos-75-euros', 2],
  ['sanchez ha dado a los fondos buitre la gestion de los pisos publicos', 'casa47-contrato-140-millones-fondos-buitre', 1],
  ['han registrado la sede de vox y el fiscal es hermano de uno del psoe', 'fiscalia-europea-registro-sede-vox', 1],
];

let failed = 0;
for (const [q, id, maxPos] of CASES) {
  const pos = index.search(q, 20).findIndex((r) => r.claim.id === id) + 1;
  const ok = pos > 0 && pos <= maxPos;
  if (!ok) failed++;
  console.log(`${ok ? '✓' : '✗'} "${q}" → ${id} en posición ${pos || 'ninguna'} (máx. ${maxPos})`);
}
if (failed) { console.error(`\n${failed} búsqueda(s) no encuentran lo esperado`); process.exit(1); }
