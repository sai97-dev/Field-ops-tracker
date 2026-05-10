const geolib = require('geolib');

function calculateDistance(point1, point2) {
  return geolib.getDistance(
    { latitude: point1.lat, longitude: point1.lng },
    { latitude: point2.lat, longitude: point2.lng }
  );
}

function isWithinRadius(agentLocation, storeLocation, radiusMeters) {
  const distance = calculateDistance(agentLocation, storeLocation);
  return { isValid: distance <= radiusMeters, distance };
}

function formatDistance(meters) {
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
  return `${Math.round(meters)} m`;
}

module.exports = { calculateDistance, isWithinRadius, formatDistance };
