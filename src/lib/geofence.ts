export type CompanyAreaConfig = {
  locationName: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  workStartTime: string; // "HH:mm" e.g. "09:00"
};

export const DEFAULT_COMPANY_AREA: CompanyAreaConfig = {
  locationName: "สำนักงานใหญ่",
  lat: 13.7563,
  lng: 100.5018,
  radiusMeters: 200,
  workStartTime: "09:00",
};

const EARTH_RADIUS_M = 6371000;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** คำนวณระยะห่างระหว่างพิกัด 2 จุดเป็นหน่วยเมตร (Haversine Formula) */
export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_M * c);
}

export function isWithinGeofence(
  userLat: number,
  userLng: number,
  area: CompanyAreaConfig,
): { distanceMeters: number; inside: boolean } {
  const distanceMeters = haversineDistanceMeters(userLat, userLng, area.lat, area.lng);
  return {
    distanceMeters,
    inside: distanceMeters <= area.radiusMeters,
  };
}

/** คำนวณสถานะเข้างานอัตโนมัติ (ตรงเวลา / มาสาย) เทียบกับเวลาเข้างานมาตรฐาน */
export function computeAttendanceStatus(
  timeHHMM: string,
  workStartTimeHHMM: string = DEFAULT_COMPANY_AREA.workStartTime,
): "ON_TIME" | "LATE" {
  const [h, m] = timeHHMM.split(":").map((v) => Number(v) || 0);
  const [sh, sm] = workStartTimeHHMM.split(":").map((v) => Number(v) || 0);
  return h * 60 + m > sh * 60 + sm ? "LATE" : "ON_TIME";
}

/** ดึงวันที่ (YYYY-MM-DD) และเวลา (HH:mm) ปัจจุบันตามเวลาไทย (Asia/Bangkok) */
export function getBangkokNow(date: Date = new Date()): {
  isoDate: string;
  timeHHMM: string;
  timeHHMMSS: string;
} {
  const dateFmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const timeFmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Bangkok",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const isoDate = dateFmt.format(date);
  const timeHHMMSS = timeFmt.format(date);
  return {
    isoDate,
    timeHHMM: timeHHMMSS.slice(0, 5),
    timeHHMMSS,
  };
}

export function formatDistanceTh(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(2)} กม.`;
  }
  return `${meters.toLocaleString("th-TH")} ม.`;
}
