import React, { useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { Palette } from '@/constants/design-system';

type LiveOsmMapProps = {
  latitude: number;
  longitude: number;
  homeLatitude?: number | null;
  homeLongitude?: number | null;
  safeZoneRadius?: number;
  elderName?: string;
  statusLabel?: string;
  isSos?: boolean;
  interactive?: boolean;
  zoom?: number;
};

export function LiveOsmMap({
  latitude,
  longitude,
  homeLatitude,
  homeLongitude,
  safeZoneRadius = 250,
  elderName = 'Nanaji',
  statusLabel = 'Live location',
  isSos = false,
  interactive = true,
  zoom = 16,
}: LiveOsmMapProps) {
  const html = useMemo(() => {
    const markerColor = isSos ? Palette.coralDeep : Palette.primary;
    const ringColor = isSos ? Palette.coral : Palette.primary;
    const hLat = homeLatitude ?? latitude;
    const hLng = homeLongitude ?? longitude;
    const safeName = elderName.replace(/['"<>]/g, '');
    const safeLabel = statusLabel.replace(/['"<>]/g, '');

    return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=${interactive ? 'yes' : 'no'}">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: #F7ECE0;
      font-family: -apple-system, BlinkMacSystemFont, "Nunito", sans-serif;
    }
    .elder-pin {
      display: flex;
      flex-direction: column;
      align-items: center;
      transform: translate(-50%, -50%);
    }
    .elder-dot {
      width: 24px;
      height: 24px;
      border-radius: 9999px;
      background: ${markerColor};
      border: 4px solid #FFFFFF;
      box-shadow: 0 3px 10px rgba(0,0,0,0.28);
    }
    .elder-label {
      margin-top: 6px;
      padding: 4px 10px;
      border-radius: 9999px;
      background: #FFFFFF;
      border: 1px solid #E6DDD3;
      color: #2B2B2B;
      font-size: 12px;
      font-weight: 700;
      white-space: nowrap;
      box-shadow: 0 2px 6px rgba(0,0,0,0.12);
    }
    .home-pin {
      width: 28px;
      height: 28px;
      border-radius: 9999px;
      background: #FFFFFF;
      border: 2px solid #1F6F6B;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      box-shadow: 0 2px 6px rgba(0,0,0,0.18);
      transform: translate(-50%, -50%);
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = L.map('map', {
      zoomControl: false,
      attributionControl: false,
      dragging: ${interactive},
      touchZoom: ${interactive},
      scrollWheelZoom: ${interactive},
      doubleClickZoom: ${interactive}
    }).setView([${latitude}, ${longitude}], ${zoom});

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19
    }).addTo(map);

    // Home safe zone circle
    L.circle([${hLat}, ${hLng}], {
      color: '${ringColor}',
      fillColor: '${ringColor}',
      fillOpacity: 0.14,
      weight: 2,
      radius: ${safeZoneRadius}
    }).addTo(map);

    // Home pin
    L.marker([${hLat}, ${hLng}], {
      icon: L.divIcon({
        className: '',
        html: '<div class="home-pin">🏠</div>',
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      })
    }).addTo(map);

    // Elder live location marker
    L.marker([${latitude}, ${longitude}], {
      icon: L.divIcon({
        className: '',
        html: '<div class="elder-pin"><div class="elder-dot"></div><div class="elder-label">${safeName} · ${safeLabel}</div></div>',
        iconSize: [0, 0],
        iconAnchor: [0, 0]
      })
    }).addTo(map);
  </script>
</body>
</html>`;
  }, [
    latitude,
    longitude,
    homeLatitude,
    homeLongitude,
    safeZoneRadius,
    elderName,
    statusLabel,
    isSos,
    interactive,
    zoom,
  ]);

  if (Platform.OS === 'web') {
    return (
      <View style={styles.container}>
        <View style={styles.webPlaceholder} />
      </View>
    );
  }

  return (
    <View style={styles.container} pointerEvents={interactive ? 'auto' : 'none'}>
      <WebView
        source={{ html }}
        style={styles.webview}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={interactive}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.surfaceContainer,
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  webPlaceholder: {
    flex: 1,
    backgroundColor: Palette.surfaceContainer,
  },
});
