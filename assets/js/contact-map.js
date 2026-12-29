const style = 'https://tiles.openfreemap.org/styles/bright';
const colors = [
  ['background', 'background-color', '#fff4df'],
  ['landuse-residential', 'fill-color', '#fff0d8'],
  ['park', 'fill-color', '#c4e9a9'],
  ['water', 'fill-color', '#9cdef4'],
  ['building', 'fill-color', '#f4d0ad'],
];

const roadShieldLayers = new Set([
  'highway-shield-non-us',
  'highway-shield-us-interstate',
  'road_shield_us',
]);

function transformMapStyle(_url, style) {
  if (!Array.isArray(style?.layers)) return style;
  return {
    ...style,
    layers: style.layers.map(layer => {
      if (!roadShieldLayers.has(layer.id) || !Array.isArray(layer.filter)) return layer;
      return {
        ...layer,
        // Missing ref_length values must not reach the numeric comparison.
        filter: ['all', ['==', ['typeof', ['get', 'ref_length']], 'number'], layer.filter],
      };
    }),
  };
}

export async function mountMap(root) {
  const container = root.querySelector('[data-map-view]');
  const center = [Number(root.dataset.longitude), Number(root.dataset.latitude)];
  const { Map, setWorkerUrl } = await import('./vendor/maplibre-gl/maplibre-gl.mjs');
  setWorkerUrl(new URL('./vendor/maplibre-gl/maplibre-gl-worker.mjs', import.meta.url).href);
  const map = new Map({
    container,
    center,
    zoom: 16,
    interactive: false,
    attributionControl: false,
    transformStyle: transformMapStyle,
  });
  map.setMissingStyleImageResolver(id => {
    if (map.hasImage(id)) return;
    // OpenFreeMap's sprite does not contain every icon used by its style.
    map.addImage(id, { width: 1, height: 1, data: new Uint8Array(4) });
  });
  map.once('style.load', () => {
    for (const [layer, property, color] of colors) {
      if (map.getLayer(layer)) map.setPaintProperty(layer, property, color);
    }
  });

  let failed = false;
  map.on('error', () => {
    failed = true;
    container.classList.remove('map-ready');
  });
  map.on('webglcontextlost', () => container.classList.remove('map-ready'));
  map.on('idle', () => {
    if (!failed) container.classList.add('map-ready');
  });
  map.setStyle(style);
}
