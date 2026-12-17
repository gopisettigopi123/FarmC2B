const getRouteEstimate = async (origin, destination) => {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key || origin?.lat == null || origin?.lng == null || destination?.lat == null || destination?.lng == null) return null;
  const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}&key=${encodeURIComponent(key)}`;
  const response = await fetch(url);
  if (!response.ok) return null;
  const data = await response.json();
  const leg = data.routes?.[0]?.legs?.[0];
  if (!leg) return null;
  return { distanceKm: Math.round((leg.distance.value / 1000) * 100) / 100, durationMinutes: Math.ceil(leg.duration.value / 60) };
};

module.exports = { getRouteEstimate };
