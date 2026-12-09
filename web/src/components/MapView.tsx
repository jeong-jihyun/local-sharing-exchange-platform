"use client";
// 무료 OpenStreetMap 지도. 정확한 위치 대신 동 중심(약 1km 단위)에 원으로 글 수만 보여 준다.
import "leaflet/dist/leaflet.css";
import { Circle, CircleMarker, MapContainer, TileLayer, Tooltip, useMap } from "react-leaflet";
import { useEffect } from "react";
import { dongOf, postDong, type Dong, type Post } from "@/lib/data";

function Fit({ lat, lon, radiusKm }: { lat: number; lon: number; radiusKm: number }) {
  const map = useMap();
  useEffect(() => {
    const zoom = radiusKm <= 1 ? 14 : radiusKm <= 2 ? 13 : 12;
    map.setView([lat, lon], zoom);
  }, [map, lat, lon, radiusKm]);
  return null;
}

export default function MapView({ posts, dongId, radiusKm, selected, onSelect }: {
  posts: Post[]; dongId: string; radiusKm: number; selected: string | null; onSelect: (dongId: string | null) => void;
}) {
  const me = dongOf(dongId);
  const counts = new Map<string, { d: Dong; n: number }>();
  posts.forEach((p) => { const d = postDong(p); const c = counts.get(d.id); counts.set(d.id, { d, n: (c?.n ?? 0) + 1 }); });

  return (
    <div className="map-box">
      <MapContainer center={[me.lat, me.lon]} zoom={13} scrollWheelZoom={false} style={{ height: "100%", width: "100%" }} attributionControl>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap' />
        <Fit lat={me.lat} lon={me.lon} radiusKm={radiusKm} />
        <Circle center={[me.lat, me.lon]} radius={radiusKm * 1000} pathOptions={{ color: "#236B58", weight: 1.5, fillOpacity: 0.06 }} />
        {[...counts.values()].map(({ d, n }) => {
          const on = selected === d.id;
          return (
            <CircleMarker key={d.id} center={[d.lat, d.lon]} radius={14 + Math.min(n, 6) * 2}
              pathOptions={{ color: on ? "#17483D" : "#236B58", weight: on ? 3 : 2, fillColor: on ? "#D9F27A" : "#236B58", fillOpacity: on ? 0.9 : 0.75 }}
              eventHandlers={{ click: () => onSelect(on ? null : d.id) }}>
              <Tooltip permanent direction="center" className={on ? "map-count on" : "map-count"}>{n}</Tooltip>
            </CircleMarker>
          );
        })}
        <CircleMarker center={[me.lat, me.lon]} radius={6} pathOptions={{ color: "#fff", weight: 2, fillColor: "#2F6BFF", fillOpacity: 1 }}>
          <Tooltip direction="top">내 동네 {me.name}</Tooltip>
        </CircleMarker>
      </MapContainer>
      <p className="map-note">동 단위 원에 글 수만 보여요 · 원을 누르면 그 동네 글만 보여요</p>
    </div>
  );
}
