import { DESTINATIONS, PlayerLocation } from '@/constants/geography';
import { palette as P } from '@/constants/colors';
export interface MapViewState {
  player: PlayerLocation | null;
  selected: string;
  center: 'overview' | 'destination' | 'player';
  command: number;
}
export interface GeographicMapProps {
  value: MapViewState;
  onEvent: (type: string, id?: string) => void;
}

export const MAP_COPYRIGHT_URL = 'https://www.openstreetmap.org/copyright';

// No location API in the embedded page. The host provides a one-shot reading.
// Nothing is sent to a HAJAR backend or stored in browser storage. Tile requests
// still disclose the viewed area and IP to OSM; HTTP caches are managed by the host.
export const MAP_DOCUMENT = `<!doctype html><html lang="ar"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="anonymous">
<style>html,body,#map{height:100%;margin:0;background:${P.sand}}.leaflet-tooltip{direction:rtl;font-family:Arial,sans-serif;font-size:13px;font-weight:bold}
.leaflet-control-attribution{font-size:10px}.landmark{border:3px solid ${P.cream};border-radius:50%;background:${P.palm};color:${P.cream};text-align:center;font:bold 16px/28px Arial;box-sizing:border-box}.selected{background:${P.terracotta}}</style>
<script>
function send(type,id){var v=JSON.stringify({hajarMap:true,type:type,id:id});if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(v);else window.parent.postMessage(v,'*')}
window.addEventListener('offline',function(){send('offline')});
window.addEventListener('online',function(){send('reconnected')});
var bootTimer=setTimeout(function(){send(navigator.onLine===false?'offline':'error')},15000);
</script>
</head><body><div id="map" role="region" aria-label="خريطة معالم الأحساء"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin="anonymous" onerror="send('error')"></script>
<script>
try{
var places=${JSON.stringify(DESTINATIONS)};
var map=L.map('map',{attributionControl:true}).fitBounds(places.map(function(p){return [p.latitude,p.longitude]}),{padding:[36,45]});
map.attributionControl.setPrefix(false);
var tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a id="osm-copyright" href="${MAP_COPYRIGHT_URL}" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'}).addTo(map);
document.getElementById('osm-copyright').addEventListener('click',function(e){
 if(window.ReactNativeWebView){e.preventDefault();send('attribution')}
});
var tileFailed=false, tileTimer;
tiles.on('loading',function(){tileFailed=false;send('loading');clearTimeout(tileTimer);tileTimer=setTimeout(function(){send('error')},15000)});
tiles.on('tileerror',function(){tileFailed=true;send(navigator.onLine===false?'offline':'error')});
tiles.on('load',function(){clearTimeout(tileTimer);if(!tileFailed)send('ready')});
var markers=places.map(function(p,i){
 var marker=L.marker([p.latitude,p.longitude],{icon:L.divIcon({className:'',html:'<div class="landmark">'+(i+1)+'</div>',iconSize:[30,30]})}).addTo(map);
 marker.bindTooltip(p.name,{permanent:true,direction:'right',offset:[12,0]});
 marker.on('click',function(){send('select',p.id)});return marker;
});
// Names never overlap: the selected place keeps its name, then each other name shows only if it has room
// (its number stays on the map, and the full list is under the map). Re-checked after every zoom or move.
var selectedId=places[0].id;
function declutter(){
 // Numbered pins are obstacles too, so a name never hides another place's number.
 var pins=markers.map(function(m){var el=m.getElement();return el?el.getBoundingClientRect():null});
 var placed=[];var order=markers.map(function(m,i){return i}).sort(function(a,b){return (places[b].id===selectedId)-(places[a].id===selectedId)||a-b});
 order.forEach(function(i){var t=markers[i].getTooltip();var el=t&&t.getElement();if(!el)return;el.style.visibility='visible';
  var r=el.getBoundingClientRect();var over=function(q){return q&&r.left<q.right+4&&r.right+4>q.left&&r.top<q.bottom+2&&r.bottom+2>q.top};
  var hit=placed.some(over)||pins.some(function(q,j){return j!==i&&over(q)});
  if(hit&&places[i].id!==selectedId)el.style.visibility='hidden';else placed.push(r)});
}
map.on('zoomend moveend',function(){setTimeout(declutter,0)});
setTimeout(declutter,300);
var player=null, accuracy=null, lastCommand=-1;
window.applyView=function(v){
 selectedId=v.selected||selectedId;
 markers.forEach(function(m,i){m.setIcon(L.divIcon({className:'',html:'<div class="landmark '+(places[i].id===v.selected?'selected':'')+'">'+(i+1)+'</div>',iconSize:[30,30]}))});
 if(player){map.removeLayer(player);player=null}if(accuracy){map.removeLayer(accuracy);accuracy=null}
 if(v.player){
  var point=[v.player.latitude,v.player.longitude];
  if(v.player.accuracy!==null)accuracy=L.circle(point,{radius:v.player.accuracy,color:'#1769aa',weight:1,fillOpacity:.08}).addTo(map);
  player=L.circleMarker(point,{radius:8,color:'#ffffff',weight:3,fillColor:'#1769aa',fillOpacity:1}).addTo(map).bindTooltip('موقعك · آخر قراءة');
 }
 if(v.command!==lastCommand){
  lastCommand=v.command;
  if(v.center==='player'&&v.player)map.setView([v.player.latitude,v.player.longitude],15);
  else if(v.center==='destination'){var p=places.find(function(p){return p.id===v.selected});if(p)map.setView([p.latitude,p.longitude],16)}
  else map.fitBounds(places.map(function(p){return [p.latitude,p.longitude]}),{padding:[36,45]});
 }
 setTimeout(declutter,50);
};
window.addEventListener('message',function(e){if(e.source!==window.parent)return;try{var v=JSON.parse(e.data);if(v.type==='view')window.applyView(v.value)}catch(_){}});
clearTimeout(bootTimer);send('init');
if(navigator.onLine===false)send('offline');
setTimeout(function(){map.invalidateSize()},200);
}catch(e){send('error')}
</script></body></html>`;
