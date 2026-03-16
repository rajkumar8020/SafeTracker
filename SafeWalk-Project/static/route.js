
// document.addEventListener("DOMContentLoaded", function () {

//   // ------------------ MAP SETUP ------------------
//   var redZonesArray = [];
//   var routingControls = [];
//   var map = L.map('map').setView([17.3850, 78.4867], 13);

//   var streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
//     attribution: '© OpenStreetMap contributors'
//   });

//   var satelliteLayer = L.tileLayer('http://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
//     maxZoom: 20,
//     subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
//     attribution: '© Google Maps'
//   });

//   streetLayer.addTo(map);

//   var baseMaps = {
//     "Street View": streetLayer,
//     "Satellite View": satelliteLayer
//   };
 
//   L.control.layers(baseMaps).addTo(map);

//   // ================= GEOCODE LOCATION =================
//   async function geocodeLocation(input) {
//     if(/^\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?\s*$/.test(input)){
//       const parts = input.split(",");
//       return {
//         lat: parseFloat(parts[0].trim()),
//         lon: parseFloat(parts[1].trim())
//       };
//     }

//     const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(input)}`;
//     const res = await fetch(url);
//     const data = await res.json();

//     if(data.length === 0){
//       throw new Error("Location not found: " + input);
//     }

//     return {
//       lat: parseFloat(data[0].lat),
//       lon: parseFloat(data[0].lon)
//     };
//   }

//   // ================= LOAD DANGER ZONES =================
//   async function loadDangerZones(lat, lon, radius = 5000){
//     const res = await fetch("https://overpass-api.de/api/interpreter",{
//       method:"POST",
//       body:`[out:json][timeout:25];
//       (
//         node["amenity"="bar"](around:${radius},${lat},${lon});
//         node["amenity"="nightclub"](around:${radius},${lat},${lon});
//         node["shop"="alcohol"](around:${radius},${lat},${lon});
//         node["amenity"="casino"](around:${radius},${lat},${lon});
//         node["amenity"="bus_station"](around:${radius},${lat},${lon});
//         node["railway"="station"](around:${radius},${lat},${lon});
//         node["amenity"="parking"](around:${radius},${lat},${lon});
//         node["amenity"="marketplace"](around:${radius},${lat},${lon});
//         node["amenity"="police"](around:${radius},${lat},${lon});
//         node["amenity"="hospital"](around:${radius},${lat},${lon});
//         node["amenity"="fire_station"](around:${radius},${lat},${lon});
//       );
//       out body;`
//     });

//     const text = await res.text();
//     if(text.startsWith("<")){
//       console.log("Overpass API returned error");
//       return;
//     }

//     const data = JSON.parse(text);
//     redZonesArray = [];
//     if(!data.elements) return;
//     data.elements.forEach(place => {
//       let plat = place.lat;
//       let plon = place.lon;
//       let color = "yellow";
//       let label = "Moderate Risk Area";

//       if(place.tags?.amenity === "bar" || place.tags?.shop === "alcohol" || place.tags?.amenity === "nightclub" || place.tags?.amenity === "casino"){
//         color = "red";
//         label = "High Risk Area";
//       }

//       if(place.tags?.amenity === "hospital" || place.tags?.amenity === "police" || place.tags?.amenity === "fire_station"){
//         color = "green";
//         label = "Safe Area";
//       }

//       let circle = L.circle([plat,plon],{
//         color:color,
//         fillColor:color,
//         fillOpacity:0.4,
//         radius: 200 * (window.riskMultiplier || 1.0),
//         stroke:false
//       }).addTo(map).bindPopup(label);

//       if(color==="red") redZonesArray.push(circle);
//     });
//   }

//   // ================= FIND ROUTE & ANALYZE =================
//   window.findRoute = async function(){
//     document.getElementById("loader").style.display="block";
   
//     try {
//       let startInput = document.getElementById("start").value;
//       let endInput = document.getElementById("end").value;

//       let start = await geocodeLocation(startInput);
//       let end = await geocodeLocation(endInput);

//       // Cleanup
//       map.eachLayer(layer => { if(layer instanceof L.Circle) map.removeLayer(layer); });
//       routingControls.forEach(ctrl => map.removeControl(ctrl));
//       routingControls = [];

//       await loadDangerZones(start.lat, start.lon, 5000);
//       await loadDangerZones(end.lat, end.lon, 5000);

//       // 1. Shortest Route
//       let mainCtrl = L.Routing.control({
//         waypoints: [L.latLng(start.lat,start.lon), L.latLng(end.lat,end.lon)],
//         showAlternatives: true,
//         lineOptions: { styles: [{color:"red", weight:5}] },
//         altLineOptions: { styles: [{color:"#6EC1FF", weight:5}] },
//         createMarker: () => null,
//         show:true
//       })
//       .addTo(map);

//       routingControls.push(mainCtrl);

//       // 2. Safe Route Logic — avoidance radius scaled by risk multiplier
//       const multiplier   = window.riskMultiplier || 1.0;
//       const avoidRadius  = 500 * multiplier;   // Day: 500m  |  Night: 900m
//       const detourOffset = 0.002 * multiplier; // Night detour is wider too

//       let safeWaypoints = [L.latLng(start.lat,start.lon)];
//       redZonesArray.forEach(zone => {
//         let distance = map.distance([start.lat,start.lon], zone.getLatLng());
//         if(distance < avoidRadius){
//           safeWaypoints.push(L.latLng(
//             zone.getLatLng().lat + detourOffset,
//             zone.getLatLng().lng + detourOffset
//           ));
//         }
//       });
//       safeWaypoints.push(L.latLng(end.lat,end.lon));

//       // let safeCtrl = L.Routing.control({
//       //   waypoints: safeWaypoints,
//       //   lineOptions: { styles: [{color:"#0d3b66", weight:6}] },
//       //   createMarker: () => null,
//       //   show:false
//       // }).addTo(map);

//       // routingControls.push(safeCtrl);
//       // Draw safe route WITHOUT creating a route box
// // let safeRoute = L.Routing.line(
// //   L.Routing.plan(safeWaypoints, {
// //     createMarker: () => null
// //   }),
// //   {
// //     styles: [{ color: "#0d3b66", weight: 6 }]
// //   }
// // ).addTo(map);
// let safeCtrl = L.Routing.control({
//   waypoints: safeWaypoints,
//   lineOptions: {
//     styles: [{color:"#0d3b66", weight:6}]
//   },
//   createMarker: () => null,
//   show: false
// }).addTo(map);

// routingControls.push(safeCtrl);
//     } catch(err) {
//       alert(err.message);
//     }
//     document.getElementById("loader").style.display="none";
//   };
// });
/* ═══════════════════════════════════════════════
   SafeWalk — route.js
   Route Finder Page Logic
   ═══════════════════════════════════════════════ */

document.addEventListener("DOMContentLoaded", function () {

  /* ── MAP INIT ── */
  var map = L.map("map", { zoomControl: true }).setView([17.3850, 78.4867], 13);

  var streetLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "© OpenStreetMap contributors",
    maxZoom: 19
  });

  var satelliteLayer = L.tileLayer("https://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}", {
    maxZoom: 20,
    subdomains: ["mt0","mt1","mt2","mt3"],
    attribution: "© Google Maps"
  });

  streetLayer.addTo(map);

  L.control.layers({
    "🗺 Street View": streetLayer,
    "🛰 Satellite":   satelliteLayer
  }).addTo(map);

  /* ── STATE ── */
  var redZonesArray   = [];
  var routingControls = [];

  /* ── GEOCODE ── */
  async function geocodeLocation(input) {
    input = input.trim();

    /* lat,lon format */
    if (/^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/.test(input)) {
      const parts = input.split(",");
      return { lat: parseFloat(parts[0]), lon: parseFloat(parts[1]) };
    }

    /* Place name via Nominatim */
    const url  = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(input)}&limit=1`;
    const res  = await fetch(url, { headers: { "Accept-Language": "en" } });
    const data = await res.json();

    if (!data.length) throw new Error(`Location not found: "${input}"`);

    return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
  }

  /* ── LOAD DANGER ZONES ── */
  async function loadDangerZones(lat, lon, radius) {
    const query = `[out:json][timeout:20];(
      node["amenity"="bar"](around:${radius},${lat},${lon});
      node["amenity"="nightclub"](around:${radius},${lat},${lon});
      node["shop"="alcohol"](around:${radius},${lat},${lon});
      node["amenity"="casino"](around:${radius},${lat},${lon});
      node["amenity"="bus_station"](around:${radius},${lat},${lon});
      node["railway"="station"](around:${radius},${lat},${lon});
      node["amenity"="parking"](around:${radius},${lat},${lon});
      node["amenity"="marketplace"](around:${radius},${lat},${lon});
      node["amenity"="police"](around:${radius},${lat},${lon});
      node["amenity"="hospital"](around:${radius},${lat},${lon});
      node["amenity"="fire_station"](around:${radius},${lat},${lon});
    );out body;`;

    const res  = await fetch("https://overpass-api.de/api/interpreter", { method:"POST", body:query });
    const text = await res.text();

    if (text.startsWith("<")) {
      console.warn("Overpass API returned XML error");
      return;
    }

    const data = JSON.parse(text);
    if (!data.elements) return;

    data.elements.forEach(place => {
      if (!place.lat || !place.lon) return;

      const tags  = place.tags || {};
      let color   = "#facc15";
      let label   = "⚠ Caution Area";

      if (tags.amenity === "bar" || tags.shop === "alcohol" ||
          tags.amenity === "nightclub" || tags.amenity === "casino") {
        color = "#ff3b5c"; label = "🔴 High Risk Area";
      }

      if (tags.amenity === "hospital" || tags.amenity === "police" ||
          tags.amenity === "fire_station") {
        color = "#00ff9d"; label = "🟢 Safe Area";
      }

      const circleRadius = 200 * (window.riskMultiplier || 1.0);

      const circle = L.circle([place.lat, place.lon], {
        color,
        fillColor: color,
        fillOpacity: 0.35,
        radius: circleRadius,
        stroke: false
      }).addTo(map).bindPopup(`<b>${label}</b>${tags.name ? "<br>" + tags.name : ""}`);

      if (color === "#ff3b5c") redZonesArray.push(circle);
    });
  }

  /* ── MAIN: FIND ROUTE ── */
  window.findRoute = async function () {
    const startInput = document.getElementById("start").value.trim();
    const endInput   = document.getElementById("end").value.trim();

    if (!startInput || !endInput) {
      alert("Please enter both start and destination.");
      return;
    }

    /* UI: loading state */
    const findBtn = document.getElementById("findBtn");
    findBtn.disabled    = true;
    findBtn.textContent = "⏳ Finding...";
    document.getElementById("loader").style.display = "block";
    document.getElementById("routeInfo").style.display = "none";

    try {
      /* 1. Geocode both locations */
      const [start, end] = await Promise.all([
        geocodeLocation(startInput),
        geocodeLocation(endInput)
      ]);

      /* 2. Cleanup old layers */
      map.eachLayer(layer => {
        if (layer instanceof L.Circle) map.removeLayer(layer);
      });
      routingControls.forEach(ctrl => { try { map.removeControl(ctrl); } catch(e){} });
      routingControls = [];
      redZonesArray   = [];

      /* 3. Fit map to route area */
      map.fitBounds([[start.lat, start.lon], [end.lat, end.lon]], { padding:[40,40] });

      /* 4. Load danger zones around start & end */
      const zoneRadius = 5000;
      await Promise.all([
        loadDangerZones(start.lat, start.lon, zoneRadius),
        loadDangerZones(end.lat,   end.lon,   zoneRadius)
      ]);

      /* 5. Add start / end markers */
      L.marker([start.lat, start.lon], {
        icon: L.divIcon({
          className: "",
          html: `<div style="width:14px;height:14px;border-radius:50%;background:#00ff9d;border:3px solid white;box-shadow:0 0 8px rgba(0,255,157,0.6)"></div>`,
          iconSize:[14,14], iconAnchor:[7,7]
        })
      }).addTo(map).bindPopup(`<b>🟢 Start</b><br>${startInput}`);

      L.marker([end.lat, end.lon], {
        icon: L.divIcon({
          className: "",
          html: `<div style="width:14px;height:14px;border-radius:50%;background:#ff3b5c;border:3px solid white;box-shadow:0 0 8px rgba(255,59,92,0.6)"></div>`,
          iconSize:[14,14], iconAnchor:[7,7]
        })
      }).addTo(map).bindPopup(`<b>🔴 Destination</b><br>${endInput}`);

      /* 6. Shortest route (red) + alternatives (blue) */
      const mainCtrl = L.Routing.control({
        waypoints: [L.latLng(start.lat, start.lon), L.latLng(end.lat, end.lon)],
        showAlternatives: true,
        lineOptions:    { styles: [{ color:"#ff3b5c", weight:5, opacity:0.85 }] },
        altLineOptions: { styles: [{ color:"#6EC1FF", weight:4, opacity:0.6  }] },
        createMarker: () => null,
        show: true,
        routeWhileDragging: false,
        addWaypoints: false
      }).addTo(map);

      routingControls.push(mainCtrl);

      /* Show route stats when route is found */
      mainCtrl.on("routesfound", function(e) {
        const route = e.routes[0];
        const distKm = (route.summary.totalDistance / 1000).toFixed(2);
        const mins   = Math.round(route.summary.totalTime / 60);
        const danger = redZonesArray.length;

        document.getElementById("statDistance").textContent = distKm + " km";
        document.getElementById("statTime").textContent     = mins + " min";
        document.getElementById("statDanger").textContent   = danger + " zones nearby";
        document.getElementById("statMode").textContent     = window.isNightMode ? "Night 1.8×" : "Day 1×";
        document.getElementById("routeInfo").style.display  = "block";
      });

      /* 7. Safe route (green) — avoids red zones */
      const multiplier   = window.riskMultiplier || 1.0;
      const avoidRadius  = 500 * multiplier;
      const detourOffset = 0.002 * multiplier;

      let safeWaypoints = [L.latLng(start.lat, start.lon)];

      redZonesArray.forEach(zone => {
        const dist = map.distance([start.lat, start.lon], zone.getLatLng());
        if (dist < avoidRadius) {
          safeWaypoints.push(L.latLng(
            zone.getLatLng().lat + detourOffset,
            zone.getLatLng().lng + detourOffset
          ));
        }
      });

      safeWaypoints.push(L.latLng(end.lat, end.lon));

      /* Only draw safe route if it actually detours */
      if (safeWaypoints.length > 2) {
        const safeCtrl = L.Routing.control({
          waypoints: safeWaypoints,
          lineOptions: { styles: [{ color:"#00ff9d", weight:5, opacity:0.9 }] },
          createMarker: () => null,
          show: false,
          addWaypoints: false
        }).addTo(map);

        routingControls.push(safeCtrl);
      }

    } catch (err) {
      alert("⚠ " + err.message);
    } finally {
      document.getElementById("loader").style.display = "none";
      findBtn.disabled    = false;
      findBtn.textContent = "🔍 Find Safe Route";
    }
  };

  /* Allow Enter key in inputs to trigger find */
  ["start","end"].forEach(id => {
    document.getElementById(id).addEventListener("keydown", e => {
      if (e.key === "Enter") { e.preventDefault(); window.findRoute(); }
    });
  });

});