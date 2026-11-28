import React, {useEffect, useState} from 'react'
import { eventsAPI, referenceAPI } from '../services/api'

export default function AdminEventModal({ eventRaw, onClose, onSaved }){
  const [form, setForm] = useState({})
  const [types, setTypes] = useState([])
  const [statuses, setStatuses] = useState([])
  const [employees, setEmployees] = useState([])

  useEffect(()=>{
    if(eventRaw) setForm({
      title: eventRaw.title || '',
      event_type_id: eventRaw.event_type_id || '',
      incident_status_id: eventRaw.incident_status_id || '',
      responsible_id: eventRaw.responsible_id || null,
      start_date: eventRaw.start_date ? eventRaw.start_date.slice(0,16) : '',
      end_date: eventRaw.end_date ? eventRaw.end_date.slice(0,16) : '',
      ticket_price: eventRaw.ticket_price || 500,
      description: eventRaw.description || '',
    })
  }, [eventRaw])

  useEffect(()=>{
    async function loadRefs(){
      try{
        const [tRes, sRes] = await Promise.all([referenceAPI.getEventTypes(), referenceAPI.getIncidentStatuses()])
        setTypes(tRes.data?.data || tRes.data || [])
        setStatuses(sRes.data?.data || sRes.data || [])
        // employees list
        const emp = await eventsAPI.getAll() // fallback: reuse events endpoint to get employee names
        // not ideal but many servers expose employee list elsewhere; keep simple
        setEmployees(emp.data?.data?.map(e=>({ id: e.responsible_id, name: e.surname ? `${e.surname} ${e.name}` : '' })).filter(x=>x.id))
      }catch(err){
        console.error('Failed load refs', err)
      }
    }
    loadRefs()
  }, [])

  if(!eventRaw) return null

  const handleChange = (k, v) => setForm(f=>({...f, [k]: v}))

  const handleSave = async () =>{
    try{
      // server's update requires several fields; send full form
      await eventsAPI.update(eventRaw.event_id, {
        title: form.title,
        event_type_id: form.event_type_id,
        incident_status_id: form.incident_status_id,
        responsible_id: form.responsible_id,
        map_x: eventRaw.map_x,
        map_y: eventRaw.map_y,
        start_date: form.start_date,
        end_date: form.end_date,
        ticket_price: parseFloat(form.ticket_price) || 0,
        description: form.description
      })
      onSaved && onSaved()
      onClose && onClose()
    }catch(err){
      console.error('Save failed', err)
      alert('Ошибка сохранения: ' + (err.response?.data?.message || err.message))
    }
  }

  return (
    <div style={{position:'fixed', left:0, top:0, right:0, bottom:0, background:'rgba(0,0,0,0.4)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:9999}}>
      <div style={{width:520, background:'#fff', padding:16, borderRadius:6}}>
        <h3 style={{marginTop:0}}>Редактировать событие #{eventRaw.event_id}</h3>
        <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:8}}>
          <label>Тип
            <select value={form.event_type_id} onChange={e=>handleChange('event_type_id', e.target.value)}>
              <option value="">--</option>
              {types.map(t=> <option key={t.event_type_id} value={t.event_type_id}>{t.name}</option>)}
            </select>
          </label>
          <label>Статус
            <select value={form.incident_status_id} onChange={e=>handleChange('incident_status_id', e.target.value)}>
              <option value="">--</option>
              {statuses.map(s=> <option key={s.status_id} value={s.status_id}>{s.name}</option>)}
            </select>
          </label>
          <label>Ответственный
            <select value={form.responsible_id || ''} onChange={e=>handleChange('responsible_id', e.target.value || null)}>
              <option value="">--</option>
              {employees.map(emp=> <option key={emp.id} value={emp.id}>{emp.name}</option>)}
            </select>
          </label>
          <label>Цена билета (₽)
            <input type="number" step="0.01" min="0" value={form.ticket_price} onChange={e=>handleChange('ticket_price', e.target.value)} />
          </label>
          <label>Дата начала
            <input type="datetime-local" value={form.start_date} onChange={e=>handleChange('start_date', e.target.value)} />
          </label>
          <label>Дата окончания
            <input type="datetime-local" value={form.end_date} onChange={e=>handleChange('end_date', e.target.value)} />
          </label>
          <label style={{gridColumn:'1/3'}}>Описание
            <textarea value={form.description} onChange={e=>handleChange('description', e.target.value)} style={{width:'100%'}} rows={4} />
          </label>
        </div>
        <div style={{display:'flex', justifyContent:'flex-end', gap:8, marginTop:12}}>
          <button onClick={onClose}>Отмена</button>
          <button onClick={handleSave} style={{background:'#2b6cb0', color:'#fff', border:'none', padding:'8px 12px', borderRadius:4}}>Сохранить</button>
        </div>
      </div>
    </div>
  )
}
