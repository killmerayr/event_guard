import React from 'react'

export default function SvgMap() {
  return (
    <div style={{width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f7f9'}}>
      <img src="/custom-map.svg?v=6" alt="Map" style={{width: '100%', height: '100%', objectFit: 'contain'}} />
    </div>
  )
}
