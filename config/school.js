const SCHOOL_LOCATION = {
  latitude: Number(process.env.SCHOOL_LATITUDE),
  longitude: Number(process.env.SCHOOL_LONGITUDE),
};

const GEOFENCE_RADIUS_METERS = 100;

module.exports = { SCHOOL_LOCATION, GEOFENCE_RADIUS_METERS };
