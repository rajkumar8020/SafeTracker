









// let map;
// document.addEventListener("DOMContentLoaded", function () {

//   // ------------------ MAP SETUP ------------------
//   let redZonesArray = []; // Array to store red zones
//   // let map = L.map("map").setView([0, 0], 13);
//   map = L.map("map").setView([0, 0], 13);
//   L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
//   attribution: "© OpenStreetMap contributors",
// }).addTo(map);

// /* LOAD USER REPORTED DANGER ZONES */

// fetch("/get-reports")
// .then(res=>res.json())
// .then(data=>{

// data.forEach(zone=>{

// L.circle([parseFloat(zone.lat), parseFloat(zone.lon)],{
// radius:120,
// color:"purple",
// fillOpacity:0.4
// }).addTo(map).bindPopup("User Reported Danger");

// })

// })
// //  fetch("/get-reports")
// // .then(res=>res.json())
// // .then(data=>{

// // data.forEach(zone=>{

// // L.circle([zone.lat,zone.lon],{
// // radius:120,
// // color:"purple",
// // fillOpacity:0.4
// // }).addTo(map)

// // })

// // })
//   // L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
//   //   attribution: "© OpenStreetMap contributors",
//   // }).addTo(map);
//   map.on("zoomend", function () {

//   let zoom = map.getZoom();

//   map.eachLayer(function(layer){

//     if(layer instanceof L.Circle){

//       if(zoom < 14){
//         layer.setStyle({fillOpacity:0.08});
//       } else{
//         layer.setStyle({fillOpacity:0.18});
//       }

//     }

//   });

// });
//   let marker;
//   let zonesLoaded = false;

//   // ------------------ LIVE LOCATION ------------------
//   navigator.geolocation.watchPosition(function (position) {

//     // For demo you can uncomment static coordinates:
//     // let lat = 28.644800; // Delhi central
//     // let lon = 77.216721;
//     let lat = position.coords.latitude;
//     let lon = position.coords.longitude;

//     map.setView([lat, lon], 15);

//     if (marker) {
//       marker.setLatLng([lat, lon]);
//     } else {
//       marker = L.marker([lat, lon])
//         .addTo(map)
//         .bindPopup("You are here")
//         .openPopup();
//     }

//     if (!zonesLoaded) {
//       loadDangerZones(lat, lon);
//       zonesLoaded = true;
//     }

//     // ------------------ CHECK DANGER ZONE ------------------
//     window._lastLat = lat;
//     window._lastLon = lon;
//     checkZoneStatus(lat, lon);

//   });

//   /* Exposed so walk.html toggle can re-run on mode change */
//   window.recheckZone = function () {
//     if (window._lastLat !== undefined) checkZoneStatus(window._lastLat, window._lastLon);
//   };

//   function checkZoneStatus(lat, lon) {
//     const multiplier = window.riskMultiplier || 1.0;
//     const isNight    = window.isNightMode    || false;
//     let inRedZone    = false;

//     redZonesArray.forEach(zone => {
//       /* Expand effective detection radius by the risk multiplier */
//       const effectiveRadius = zone.getRadius() * multiplier;
//       const distance = map.distance([lat, lon], zone.getLatLng());
//       if (distance <= effectiveRadius) inRedZone = true;
//     });

//     let zoneMessage = document.getElementById("zoneMessage");
//     let zoneIcon    = document.getElementById("zoneIcon");
//     let zoneText    = document.getElementById("zoneText");

//     if (inRedZone) {
//       zoneIcon.innerText    = "⚠️";
//       zoneMessage.className = "danger";
//       if (isNight) {
//         zoneText.innerText         = "🌙 Night Alert! Risk is 1.8× higher — leave this area immediately!";
//         zoneMessage.style.background = "linear-gradient(90deg,#7c3aed,#dc2626)";
//       } else {
//         zoneText.innerText           = "Caution! You are in a high-risk area. Stay alert!";
//         zoneMessage.style.background = "";
//       }
//     } else {
//       zoneIcon.innerText           = "✅";
//       zoneMessage.className        = "safe";
//       zoneMessage.style.background = "";
//       zoneText.innerText = isNight
//         ? "🌙 Night mode active (1.8×) — stay on well-lit paths. No danger detected."
//         : "You are in a safe zone. No danger around!";
//     }
//   }

//   // ------------------ DANGER ZONES ------------------
//   function loadDangerZones(lat, lon) {

//     let radius = 100000; // 5 km radius for demo
//     let query = `
//       [out:json][timeout:25];
//       (
//         node["amenity"="bar"](around:${radius},${lat},${lon});
//         way["amenity"="bar"](around:${radius},${lat},${lon});
//         relation["amenity"="bar"](around:${radius},${lat},${lon});

//         node["amenity"="nightclub"](around:${radius},${lat},${lon});
//         way["amenity"="nightclub"](around:${radius},${lat},${lon});
//         relation["amenity"="nightclub"](around:${radius},${lat},${lon});

//         node["shop"="alcohol"](around:${radius},${lat},${lon});
//         way["shop"="alcohol"](around:${radius},${lat},${lon});
//         relation["shop"="alcohol"](around:${radius},${lat},${lon});

//         node["amenity"="casino"](around:${radius},${lat},${lon});
//         way["amenity"="casino"](around:${radius},${lat},${lon});
//         relation["amenity"="casino"](around:${radius},${lat},${lon});
        
//         node["amenity"="bus_station"](around:${radius},${lat},${lon});
//         node["railway"="station"](around:${radius},${lat},${lon});
//         node["amenity"="parking"](around:${radius},${lat},${lon});
//         node["amenity"="marketplace"](around:${radius},${lat},${lon});

//         node["amenity"="police"](around:${radius},${lat},${lon});
//         node["amenity"="hospital"](around:${radius},${lat},${lon});
//         node["amenity"="fire_station"](around:${radius},${lat},${lon});
//         node["amenity"="atm"](around:${radius},${lat},${lon});
// node["amenity"="bank"](around:${radius},${lat},${lon});
// node["amenity"="pharmacy"](around:${radius},${lat},${lon});
// node["amenity"="school"](around:${radius},${lat},${lon});
// node["amenity"="college"](around:${radius},${lat},${lon});
// node["amenity"="restaurant"](around:${radius},${lat},${lon});
// node["highway"="bus_stop"](around:${radius},${lat},${lon});
//       );
//       out body;
//     `;

//     fetch("https://overpass-api.de/api/interpreter", {
//       method: "POST",
//       body: query
//     })
//       .then(response => response.json())
//       .then(data => {

//         data.elements.forEach(place => {
//           let plat = place.lat;
//           let plon = place.lon;

//           let color = "yellow";
//           let label = "Moderate Risk Area";

//           if (
//   place.tags.amenity === "bar" ||
//   place.tags.shop === "alcohol" ||
//   place.tags.amenity === "nightclub" ||
//   place.tags.amenity === "casino"
// ) {
//   color = "red";
//   label = "High Risk Area";
// }

// // SAFE AREAS
// if (
//   place.tags.amenity === "hospital" ||
//   place.tags.amenity === "police" ||
//   place.tags.amenity === "fire_station" ||
//   place.tags.amenity === "school" ||
//   place.tags.amenity === "college"
// ) {
//   color = "green";
//   label = "Safe Area";
// }

// // MODERATE
// if (
//   place.tags.amenity === "bus_station" ||
//   place.tags.highway === "bus_stop" ||
//   place.tags.amenity === "marketplace" ||
//   place.tags.amenity === "restaurant"
// ) {
//   color = "orange";
//   label = "Moderate Risk Area";
// }

//           let circle = L.circle([plat, plon], {
//             color: color,
//             fillColor: color,
//             fillOpacity: 0.18,
//             radius: 200 * (window.riskMultiplier || 1.0),
//             stroke:false
            
//           }).addTo(map).bindPopup(label);

//           if (color === "red") redZonesArray.push(circle);
//         });

//       })
//       .catch(err => console.log("Danger zone error:", err));
//   }

//   // ------------------ SOS SYSTEM ------------------
//   let sosButton = document.querySelector(".sos-btn");
//   let stopButton = document.querySelector(".stop-btn");

//   let sosModal = document.getElementById("sosModal");
//   let countdownElement = document.getElementById("countdown");

//   let cancelButton = document.getElementById("cancelSOS");
//   let sendNowButton = document.getElementById("sendSOSNow");

//   let countdownTimer;
//   let trackingInterval;

//   // SHOW SOS COUNTDOWN
//   sosButton.addEventListener("click", () => {
//     let timeLeft = 5;
//     countdownElement.textContent = timeLeft;
//     sosModal.style.display = "block";

//     countdownTimer = setInterval(() => {
//       timeLeft--;
//       countdownElement.textContent = timeLeft;

//       if (timeLeft <= 0) {
//         clearInterval(countdownTimer);
//         sosModal.style.display = "none";
//         actuallySendSOS();
//       }

//     }, 1000);
//   });

//   // CANCEL SOS
//   cancelButton.addEventListener("click", () => {
//     clearInterval(countdownTimer);
//     sosModal.style.display = "none";
//   });

//   // SEND SOS IMMEDIATELY
//   sendNowButton.addEventListener("click", () => {
//     clearInterval(countdownTimer);
//     sosModal.style.display = "none";
//     actuallySendSOS();
//   });

//   // START SOS TRACKING
//   function actuallySendSOS() {
//     alert("🚨 SOS Activated! Live tracking started.");
//     stopButton.style.display = "block";

//     navigator.geolocation.getCurrentPosition(function (position) {
//       sendLocation(position.coords.latitude, position.coords.longitude);
//     });

//     trackingInterval = setInterval(function () {
//       navigator.geolocation.getCurrentPosition(function (position) {
//         sendLocation(position.coords.latitude, position.coords.longitude);
//       });
//     }, 60000);
//   }

//   // SEND LOCATION TO FLASK BACKEND
//   function sendLocation(lat, lon) {
//     fetch("/send-sos", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({ lat, lon }),
//     });
//   }

//   // STOP SOS TRACKING
//   window.stopSOS = function () {
//     clearInterval(trackingInterval);
//     stopButton.style.display = "none";
//     alert("🛑 SOS tracking stopped.");
//   };

// });

/* ═══════════════════════════════════════════════
   SafeWalk — script.js
   Live Walk Page Logic
   ═══════════════════════════════════════════════ */

let map;

document.addEventListener("DOMContentLoaded", function () {

  /* ── MAP INIT ── */
  map = L.map("map", { zoomControl: true }).setView([17.3850, 78.4867], 13);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "© OpenStreetMap contributors",
    maxZoom: 19
  }).addTo(map);

  /* ── STATE ── */
  let redZonesArray = [];
  let marker        = null;
  let zonesLoaded   = false;
  let accuracyCircle = null;

  /* ── LOAD USER-REPORTED ZONES ── */
  fetch("/get-reports")
    .then(res => res.json())
    .then(data => {
      data.forEach(zone => {
        L.circle([parseFloat(zone.lat), parseFloat(zone.lon)], {
          radius: 120,
          color: "#a78bfa",
          fillColor: "#a78bfa",
          fillOpacity: 0.35,
          stroke: false
        }).addTo(map).bindPopup("⚠ User Reported Danger");
      });
    })
    .catch(() => {}); // Silently ignore if route not enabled

  /* ── ZOOM: adjust circle opacity ── */
  map.on("zoomend", function () {
    const zoom = map.getZoom();
    map.eachLayer(function (layer) {
      if (layer instanceof L.Circle) {
        layer.setStyle({ fillOpacity: zoom < 14 ? 0.08 : 0.22 });
      }
    });
  });

  /* ── GEOLOCATION WATCH ── */
  if (!navigator.geolocation) {
    document.getElementById("zoneText").textContent = "⚠ Geolocation not supported by your browser.";
    return;
  }

  navigator.geolocation.watchPosition(
    function (position) {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;
      const acc = position.coords.accuracy;

      /* Move map to user */
      map.setView([lat, lon], 15);

      /* User marker */
      if (marker) {
        marker.setLatLng([lat, lon]);
      } else {
        marker = L.marker([lat, lon], {
          icon: L.divIcon({
            className: "",
            html: `<div style="
              width:18px;height:18px;border-radius:50%;
              background:#00ff9d;border:3px solid white;
              box-shadow:0 0 0 4px rgba(0,255,157,0.3);
            "></div>`,
            iconSize: [18, 18],
            iconAnchor: [9, 9]
          })
        }).addTo(map).bindPopup("📍 You are here");
      }

      /* Accuracy circle */
      if (accuracyCircle) {
        accuracyCircle.setLatLng([lat, lon]).setRadius(acc);
      } else {
        accuracyCircle = L.circle([lat, lon], {
          radius: acc,
          color: "#00ff9d",
          fillColor: "#00ff9d",
          fillOpacity: 0.05,
          weight: 1,
          dashArray: "4 4"
        }).addTo(map);
      }

      /* Load danger zones once on first GPS fix */
      if (!zonesLoaded) {
        loadDangerZones(lat, lon);
        zonesLoaded = true;
      }

      /* Save for recheckZone */
      window._lastLat = lat;
      window._lastLon = lon;

      /* Check zone */
      checkZoneStatus(lat, lon);

      /* Notify walk.html safe places panel */
      if (typeof window.onLocationUpdate === "function") {
        window.onLocationUpdate(lat, lon);
      }
    },
    function (err) {
      let msg = "Could not get location.";
      if (err.code === 1) msg = "⚠ Location permission denied. Please allow GPS access.";
      if (err.code === 2) msg = "⚠ Location unavailable. Check your GPS signal.";
      if (err.code === 3) msg = "⚠ Location request timed out.";
      document.getElementById("zoneText").textContent = msg;
      document.getElementById("gpsDot") && (document.getElementById("gpsDot").className = "gps-dot danger");
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
  );

  /* ── ZONE STATUS CHECK ── */
  window.recheckZone = function () {
    if (window._lastLat !== undefined) checkZoneStatus(window._lastLat, window._lastLon);
  };

  function checkZoneStatus(lat, lon) {
    const multiplier = window.riskMultiplier || 1.0;
    const isNight    = window.isNightMode    || false;
    let   inRed      = false;

    redZonesArray.forEach(zone => {
      const effectiveRadius = zone.getRadius() * multiplier;
      if (map.distance([lat, lon], zone.getLatLng()) <= effectiveRadius) inRed = true;
    });

    const zoneBar  = document.getElementById("zoneBar");
    const zoneIcon = document.getElementById("zoneIcon");
    const zoneText = document.getElementById("zoneText");

    if (inRed) {
      zoneIcon.textContent = "⚠️";
      if (isNight) {
        zoneBar.className  = "zone-bar night-danger";
        zoneText.textContent = "🌙 Night Alert! Risk 1.8× higher — leave this area immediately!";
      } else {
        zoneBar.className  = "zone-bar danger-zone";
        zoneText.textContent = "Caution! You are in a high-risk area. Stay alert!";
      }
    } else {
      zoneIcon.textContent = "✅";
      zoneBar.className    = "zone-bar";
      zoneText.textContent = isNight
        ? "🌙 Night mode (1.8×) active — stay on well-lit paths. No danger nearby."
        : "You are in a safe zone. No immediate danger detected.";
    }
  }

  /* ── LOAD DANGER ZONES from Overpass ── */
  function loadDangerZones(lat, lon) {
    const radius = 3000; // 3km — reasonable, won't timeout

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
      node["amenity"="school"](around:${radius},${lat},${lon});
      node["amenity"="college"](around:${radius},${lat},${lon});
      node["amenity"="restaurant"](around:${radius},${lat},${lon});
      node["highway"="bus_stop"](around:${radius},${lat},${lon});
    );out body;`;

    fetch("https://overpass-api.de/api/interpreter", { method:"POST", body:query })
      .then(r => r.json())
      .then(data => {
        if (!data.elements) return;

        data.elements.forEach(place => {
          if (!place.lat || !place.lon) return;

          const tags = place.tags || {};
          let color = "#facc15";
          let label = "⚠ Caution Area";

          /* HIGH RISK */
          if (tags.amenity === "bar" || tags.shop === "alcohol" ||
              tags.amenity === "nightclub" || tags.amenity === "casino") {
            color = "#ff3b5c"; label = "🔴 High Risk Area";
          }

          /* SAFE */
          if (tags.amenity === "hospital" || tags.amenity === "police" ||
              tags.amenity === "fire_station" || tags.amenity === "school" ||
              tags.amenity === "college") {
            color = "#00ff9d"; label = "🟢 Safe Area";
          }

          /* MODERATE */
          if (tags.amenity === "bus_station" || tags.highway === "bus_stop" ||
              tags.amenity === "marketplace" || tags.amenity === "restaurant" ||
              tags.amenity === "parking" || tags.railway === "station") {
            color = "#fb923c"; label = "🟠 Moderate Risk";
          }

          const circle = L.circle([place.lat, place.lon], {
            color,
            fillColor: color,
            fillOpacity: 0.22,
            radius: 200 * (window.riskMultiplier || 1.0),
            stroke: false
          }).addTo(map).bindPopup(`<b>${label}</b><br>${tags.name || ""}`);

          if (color === "#ff3b5c") redZonesArray.push(circle);
        });

        /* After zones load, do an immediate zone check */
        if (window._lastLat !== undefined) checkZoneStatus(window._lastLat, window._lastLon);
      })
      .catch(err => console.warn("Danger zone load failed:", err));
  }

  /* ── SOS SYSTEM ── */
  const sosBtn         = document.getElementById("sosBtn");
  const stopBtn        = document.getElementById("stopBtn");
  const sosModal       = document.getElementById("sosModal");
  const countdownEl    = document.getElementById("countdown");
  const cancelBtn      = document.getElementById("cancelSOS");
  const sendNowBtn     = document.getElementById("sendSOSNow");

  let countdownTimer;
  let trackingInterval;

  sosBtn.addEventListener("click", () => {
    let timeLeft = 5;
    countdownEl.textContent = timeLeft;
    sosModal.classList.add("show");

    countdownTimer = setInterval(() => {
      timeLeft--;
      countdownEl.textContent = timeLeft;
      if (timeLeft <= 0) {
        clearInterval(countdownTimer);
        sosModal.classList.remove("show");
        actuallySendSOS();
      }
    }, 1000);
  });

  cancelBtn.addEventListener("click", () => {
    clearInterval(countdownTimer);
    sosModal.classList.remove("show");
  });

  sendNowBtn.addEventListener("click", () => {
    clearInterval(countdownTimer);
    sosModal.classList.remove("show");
    actuallySendSOS();
  });

  function actuallySendSOS() {
    stopBtn.style.display = "inline-flex";

    navigator.geolocation.getCurrentPosition(pos => {
      sendLocation(pos.coords.latitude, pos.coords.longitude);
    });

    trackingInterval = setInterval(() => {
      navigator.geolocation.getCurrentPosition(pos => {
        sendLocation(pos.coords.latitude, pos.coords.longitude);
      });
    }, 60000);
  }

  function sendLocation(lat, lon) {
    fetch("/send-sos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lat, lon })
    }).catch(() => {});
  }

  window.stopSOS = function () {
    clearInterval(trackingInterval);
    stopBtn.style.display = "none";
  };

  stopBtn.addEventListener("click", window.stopSOS);

});



