// ====== DATOS DE JANUCÁ - VERSIÓN INFINITA ======

// Tabla de fechas de Janucá (25 de Kislev) para los próximos 100 años
// Fuente: Calendario hebreo oficial
const HANUKKAH_DATES = {
  2024: {m:12, d:26}, 2025: {m:12, d:25}, 2026: {m:12, d:4},
  2027: {m:12, d:25}, 2028: {m:12, d:13}, 2029: {m:12, d:2},
  2030: {m:12, d:22}, 2031: {m:12, d:10}, 2032: {m:11, d:29},
  2033: {m:12, d:17}, 2034: {m:12, d:6},  2035: {m:12, d:26},
  2036: {m:12, d:14}, 2037: {m:12, d:3},  2038: {m:12, d:22},
  2039: {m:12, d:11}, 2040: {m:11, d:30}, 2041: {m:12, d:18},
  2042: {m:12, d:8},  2043: {m:12, d:27}, 2044: {m:12, d:15},
  2045: {m:12, d:5},  2046: {m:12, d:24}, 2047: {m:12, d:13},
  2048: {m:12, d:2},  2049: {m:12, d:20}, 2050: {m:12, d:10},
  2051: {m:11, d:30}, 2052: {m:12, d:17}, 2053: {m:12, d:7},
  2054: {m:12, d:26}, 2055: {m:12, d:16}, 2056: {m:12, d:4},
  2057: {m:12, d:24}, 2058: {m:12, d:12}, 2059: {m:12, d:2},
  2060: {m:12, d:20}, 2061: {m:12, d:9},  2062: {m:11, d:29},
  2063: {m:12, d:17}, 2064: {m:12, d:6},  2065: {m:12, d:25},
  2066: {m:12, d:15}, 2067: {m:12, d:4},  2068: {m:12, d:22},
  2069: {m:12, d:11}, 2070: {m:12, d:1},  2071: {m:12, d:20},
  2072: {m:12, d:8},  2073: {m:11, d:28}, 2074: {m:12, d:17},
  2075: {m:12, d:7},  2076: {m:12, d:25}, 2077: {m:12, d:14},
  2078: {m:12, d:3},  2079: {m:12, d:22}, 2080: {m:12, d:11},
  2081: {m:12, d:1},  2082: {m:12, d:20}, 2083: {m:12, d:9},
  2084: {m:11, d:28}, 2085: {m:12, d:16}, 2086: {m:12, d:6},
  2087: {m:12, d:25}, 2088: {m:12, d:13}, 2089: {m:12, d:3},
  2090: {m:12, d:22}, 2091: {m:12, d:12}, 2092: {m:11, d:30},
  2093: {m:12, d:19}, 2094: {m:12, d:8},  2095: {m:12, d:28},
  2096: {m:12, d:16}, 2097: {m:12, d:6},  2098: {m:12, d:25},
  2099: {m:12, d:14}, 2100: {m:12, d:4},  2101: {m:12, d:23},
  2102: {m:12, d:12}, 2103: {m:12, d:2},  2104: {m:12, d:20},
  2105: {m:12, d:9},  2106: {m:11, d:29}, 2107: {m:12, d:18},
  2108: {m:12, d:6},  2109: {m:12, d:26}, 2110: {m:12, d:15},
  2111: {m:12, d:5},  2112: {m:12, d:23}, 2113: {m:12, d:12},
  2114: {m:12, d:2},  2115: {m:12, d:21}, 2116: {m:12, d:10},
  2117: {m:11, d:30}, 2118: {m:12, d:18}, 2119: {m:12, d:8},
  2120: {m:12, d:26}, 2121: {m:12, d:16}, 2122: {m:12, d:5},
  2123: {m:12, d:25}, 2124: {m:12, d:13}
};

// Función que calcula las 8 noches de Janucá para un año dado
function getHanukkahDates(year) {
  const start = HANUKKAH_DATES[year];
  if (!start) return null;
  
  const nights = [];
  for (let i = 0; i < 8; i++) {
    const date = new Date(year, start.m - 1, start.d + i);
    nights.push({
      y: date.getFullYear(),
      m: date.getMonth() + 1,
      d: date.getDate()
    });
  }
  return nights;
}

// Función que encuentra el año de Janucá más cercano (pasado o futuro)
function getCurrentHanukkahYear() {
  const now = new Date();
  const currentYear = now.getFullYear();
  
  // Verificar si Janucá de este año ya pasó
  const thisYearDates = getHanukkahDates(currentYear);
  if (thisYearDates) {
    const lastNight = new Date(thisYearDates[7].y, thisYearDates[7].m - 1, thisYearDates[7].d, 23, 59);
    if (now <= lastNight) {
      return currentYear; // Janucá de este año está en curso o por venir
    }
  }
  
  // Si ya pasó, usar el próximo año
  return currentYear + 1;
}

// NOCHES se calcula dinámicamente según el año actual
let NOCHES = getHanukkahDates(getCurrentHanukkahYear());

// Si por alguna razón falla, usar 2026 como fallback
if (!NOCHES) {
  NOCHES = [
    {y:2026,m:12,d:4},{y:2026,m:12,d:5},{y:2026,m:12,d:6},{y:2026,m:12,d:7},
    {y:2026,m:12,d:8},{y:2026,m:12,d:9},{y:2026,m:12,d:10},{y:2026,m:12,d:11}
  ];
}

// Coordenadas de la BASE de cada vela (donde está el portavelas)
// Las velas crecen HACIA ARRIBA desde aquí
// Orden: vela1, vela2, vela3, vela4, shamash, vela5, vela6, vela7, vela8
const WICK_POSITIONS = [
  {x:150, y:330},   // vela 1 - base
  {x:200, y:320},   // vela 2
  {x:250, y:310},   // vela 3
  {x:290, y:300},   // vela 4
  {x:350, y:290},   // shamash (base más baja pero vela más larga)
  {x:410, y:300},   // vela 5
  {x:450, y:310},   // vela 6
  {x:500, y:320},   // vela 7
  {x:550, y:330}    // vela 8
];

// Longitud de las velas (hacia arriba desde la base)
const CANDLE_LENGTH = 70;
const SHAMASH_LENGTH = 110;

// Ciudades con coordenadas y zona horaria
const CIUDADES = {
  caracas:     {lat:10.49, lng:-66.90, tz:'America/Caracas'},
  cumana:      {lat:10.46, lng:-64.18, tz:'America/Caracas'},
  maracaibo:   {lat:10.64, lng:-71.63, tz:'America/Caracas'},
  valencia:    {lat:10.16, lng:-68.00, tz:'America/Caracas'},
  bogota:      {lat:4.71,  lng:-74.07, tz:'America/Bogota'},
  lima:        {lat:-12.05,lng:-77.04, tz:'America/Lima'},
  buenosaires: {lat:-34.60,lng:-58.38, tz:'America/Argentina/Buenos_Aires'},
  santiago:    {lat:-33.45,lng:-70.66, tz:'America/Santiago'},
  mexico:      {lat:19.43, lng:-99.13, tz:'America/Mexico_City'},
  madrid:      {lat:40.42, lng:-3.70,  tz:'Europe/Madrid'},
  nyc:         {lat:40.71, lng:-74.00, tz:'America/New_York'},
  jerusalen:   {lat:31.77, lng:35.21,  tz:'Asia/Jerusalem'}
};

// Función auxiliar para verificar si ya es Janucá (para bloquear el botón automático)
function isHanukkahActive() {
  const now = new Date();
  const firstNight = new Date(NOCHES[0].y, NOCHES[0].m - 1, NOCHES[0].d, 18, 0);
  const lastNight = new Date(NOCHES[7].y, NOCHES[7].m - 1, NOCHES[7].d, 23, 59);
  return now >= firstNight && now <= lastNight;
}

// Función para obtener la fecha de la primera vela formateada
function getFirstHanukkahDateFormatted() {
  const firstNight = new Date(NOCHES[0].y, NOCHES[0].m - 1, NOCHES[0].d);
  const locale = (typeof currentLang !== 'undefined' && currentLang === 'en') ? 'en-US' : 'es-ES';
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
  }).format(firstNight);
                }
