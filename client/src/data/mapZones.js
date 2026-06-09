// Simplified non-overlapping zones (max 12) for a 1200x800 canvas
// Each zone: { id, x, y, w, h, shape }
const mapZones = [
  { id: 1, x: 60, y: 60, w: 120, h: 140 },
  { id: 2, x: 300, y: 60, w: 220, h: 140 },
  { id: 3, x: 560, y: 60, w: 220, h: 140 },

  // merged zone 5+6
  { id: 5, x: 60, y: 240, w: 620, h: 180 },

  // reduced lower-left zone
  { id: 8, x: 60, y: 450, w: 300, h: 200, openAir: true },

  // removed zones 9,11,12
  // narrower zone 10
  { id:10, x: 780, y: 450, w: 180, h: 240, openAir: true }
  ,
  // open-air stage near zone 5
  { id:13, x: 880, y: 260, w: 100, h: 100, openAir: true }
];

export default mapZones;
