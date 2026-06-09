const venueDevices = {
  1: { // Main Hall
    cameras: [
      { id: 1793887657, name: 'Cam A1', location: 'Entrance' },
      { id: 1368219896, name: 'Cam A2', location: 'Main Hall Internal' }
    ],
    turnstiles: [
      { id: 't1', name: 'Turnstile A1', location: 'North Entrance' }
    ]
  },
  2: { // Big Plaza
    cameras: [
      { id: 1368219897, name: 'Cam B1', location: 'Lobby' },
      { id: 1368219898, name: 'Cam B2', location: 'Plaza Perimeter' }
    ],
    turnstiles: [ 
      { id: 't2', name: 'Turnstile B1', location: 'Main Entrance' } 
    ]
  },
  3: { // Conference Room
    cameras: [ 
      { id: 1604876734, name: 'Cam C1', location: 'Stage Left' },
      { id: 1604876735, name: 'Cam C2', location: 'Auditorium' }
    ],
    turnstiles: [ 
      { id: 't6', name: 'Turnstile C1', location: 'Stage Gate' } 
    ]
  },
  5: { // Open Area
    cameras: [ 
      { id: 1152431702, name: 'Cam D1', location: 'Corridor' }, 
      { id: 1205948331, name: 'Cam D2', location: 'Storage' } 
    ],
    turnstiles: [ 
      { id: 't3', name: 'Turnstile D1', location: 'South Gate' } 
    ]
  },
  8: { // VIP Lounge
    cameras: [ 
      { id: 1492049381, name: 'Cam E1', location: 'VIP Lobby' },
      { id: 1492049382, name: 'Cam E2', location: 'Private Zone' }
    ],
    turnstiles: [ 
      { id: 't7', name: 'Turnstile E1', location: 'VIP West Entry' } 
    ]
  },
  10: { // Stands
    cameras: [ 
      { id: 1530294811, name: 'Cam F1', location: 'Stands Sector A' },
      { id: 1530294812, name: 'Cam F2', location: 'Stands Sector B' }
    ],
    turnstiles: [ 
      { id: 't4', name: 'Turnstile F1', location: 'Main Gate' } // Оставили один СКУД
    ]
  },
  13: { // Loft
    cameras: [
      { id: 1894029481, name: 'Cam O1', location: 'Loft Internal' } // Добавили 1 камеру для Loft
    ],
    turnstiles: [ 
      { id: 't8', name: 'Turnstile O1', location: 'Field Perimeter' } 
    ]
  }
};

export default venueDevices;