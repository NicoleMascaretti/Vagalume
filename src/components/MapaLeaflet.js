import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import { useTheme } from '../theme';

const MapaLeaflet = forwardRef(function MapaLeaflet(
  { centroInicial, estacionamentos, selecionadoId, usuario, topoControles, onSelecionar, onTocarMapa, onPronto },
  ref
) {
  const { c, isDark } = useTheme();
  const webRef = useRef(null);
  const camera = useRef({ ...centroInicial, zoom: 16 });

  const run = (js) => webRef.current && webRef.current.injectJavaScript(`${js};true;`);

  useImperativeHandle(ref, () => ({
    flyTo: (lat, lng, zoom = 17) => run(`window.vg && vg.flyTo(${lat},${lng},${zoom})`),
    focar: (lat, lng, zoom = 17, offsetY = 0, offsetX = 0) =>
      run(`window.vg && vg.focar(${lat},${lng},${zoom},${offsetY},${offsetX})`),
  }));

  const pins = useMemo(
    () =>
      estacionamentos.map((e) => ({
        id: e.id,
        lat: e.latitude,
        lng: e.longitude,
        livres: e.livres,
        total: e.total,
      })),
    [estacionamentos]
  );

  const sincronizar = () => {
    run(`window.vg && vg.setPins(${JSON.stringify(pins)}, ${JSON.stringify(selecionadoId)})`);
    if (usuario) run(`window.vg && vg.setUsuario(${usuario.latitude},${usuario.longitude})`);
  };

  useEffect(sincronizar, [pins, selecionadoId, usuario]);

  const html = useMemo(() => {
    const cam = camera.current;
    return `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  html,body,#map{height:100%;width:100%;margin:0;padding:0;background:${c.mapBg}}
  .leaflet-container{background:${c.mapBg};font-family:-apple-system,Roboto,sans-serif}
  .leaflet-top.leaflet-right{top:${topoControles}px}
  .leaflet-control-attribution{font-size:9px;background:${isDark ? 'rgba(11,13,12,.7)' : 'rgba(255,255,255,.75)'}!important;color:${c.muted}}
  .leaflet-control-attribution a{color:${c.muted}}
  .leaflet-tile-pane{${isDark ? 'filter:invert(1) hue-rotate(180deg) brightness(0.85) contrast(0.9) saturate(0.6);' : 'filter:saturate(0.85);'}}
  .vg-icon{background:none;border:none}
  .wrap{width:120px;height:40px;display:flex;align-items:center;justify-content:center}
  .pin{display:flex;align-items:center;gap:6px;padding:3px 10px 3px 3px;border-radius:999px;background:${c.surface};
       border:2px solid ${c.glow};color:${c.text};font-weight:700;font-size:13px;white-space:nowrap;
       box-shadow:0 0 14px ${c.glowShadow},0 3px 8px rgba(0,0,0,.35);transition:transform .2s}
  .pin b{width:24px;height:24px;border-radius:8px;background:${c.sign};color:${c.signInk};display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px}
  .pin.quase{border-color:${c.sign};box-shadow:0 0 12px rgba(255,225,77,.35),0 3px 8px rgba(0,0,0,.35)}
  .pin.lotado{border-color:${c.line};box-shadow:0 3px 8px rgba(0,0,0,.35);color:${c.muted}}
  .pin.lotado b{background:${c.busy};color:${c.muted}}
  .pin.sel{transform:scale(1.15)}
  .me{width:16px;height:16px;border-radius:50%;background:${c.user};border:3px solid #fff;box-shadow:0 0 0 9px rgba(77,163,255,.22)}
</style></head><body><div id="map"></div>
<script>
  function post(m){ window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(m)); }
  var map = L.map('map',{zoomControl:false}).setView([${cam.latitude},${cam.longitude}],${cam.zoom});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
    maxZoom:19,
    attribution:'&copy; OpenStreetMap'
  }).addTo(map);
  map.attributionControl.setPrefix(false);
  map.attributionControl.setPosition('topright');
  map.on('click', function(){ post({type:'mapa'}); });
  map.on('moveend', function(){ var p=map.getCenter(); post({type:'camera',lat:p.lat,lng:p.lng,zoom:map.getZoom()}); });

  var markers = {}, me = null;
  function estado(p){ if(p.livres===0) return 'lotado'; if(p.livres/p.total<=0.2) return 'quase'; return 'ok'; }
  function pinHtml(p, sel){
    var e = estado(p);
    var txt = e==='lotado' ? 'lotado' : (p.livres + '/' + p.total);
    return '<div class="wrap"><div class="pin '+e+(sel?' sel':'')+'"><b>P</b>'+txt+'</div></div>';
  }
  window.vg = {
    setPins: function(pins, selId){
      pins.forEach(function(p){
        var icon = L.divIcon({className:'vg-icon', html:pinHtml(p, p.id===selId), iconSize:[120,40], iconAnchor:[60,20]});
        if(markers[p.id]){ markers[p.id].setIcon(icon); }
        else {
          markers[p.id] = L.marker([p.lat,p.lng],{icon:icon, keyboard:false}).addTo(map);
          markers[p.id].on('click', function(){ post({type:'pin', id:p.id}); });
        }
        markers[p.id].setZIndexOffset(p.id===selId?1000:0);
      });
    },
    setUsuario: function(lat,lng){
      var icon = L.divIcon({className:'vg-icon', html:'<div class="me"></div>', iconSize:[22,22], iconAnchor:[11,11]});
      if(me) me.setLatLng([lat,lng]); else me = L.marker([lat,lng],{icon:icon, interactive:false}).addTo(map);
    },
    flyTo: function(lat,lng,z){ map.flyTo([lat,lng], z, {duration:0.8}); },
    focar: function(lat,lng,z,offsetY,offsetX){
      var pt = map.project([lat,lng], z).add([offsetX||0, offsetY]);
      map.flyTo(map.unproject(pt, z), z, {duration:0.8});
    }
  };
  post({type:'pronto'});
</script></body></html>`;
  }, [isDark]);

  const onMessage = (ev) => {
    let m;
    try {
      m = JSON.parse(ev.nativeEvent.data);
    } catch (e) {
      return;
    }
    if (m.type === 'pronto') {
      sincronizar();
      onPronto && onPronto();
    }
    else if (m.type === 'pin') onSelecionar && onSelecionar(m.id);
    else if (m.type === 'mapa') onTocarMapa && onTocarMapa();
    else if (m.type === 'camera') camera.current = { latitude: m.lat, longitude: m.lng, zoom: m.zoom };
  };

  return (
    <WebView
      key={isDark ? 'escuro' : 'claro'}
      ref={webRef}
      style={[styles.map, { backgroundColor: c.mapBg }]}
      originWhitelist={['*']}
      source={{ html }}
      onMessage={onMessage}
      javaScriptEnabled
      bounces={false}
      overScrollMode="never"
      setSupportMultipleWindows={false}
    />
  );
});

export default MapaLeaflet;

const styles = StyleSheet.create({ map: { flex: 1 } });
