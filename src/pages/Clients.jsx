import { useState, useEffect, useCallback } from 'react'
import { getClients, searchClients, createClient, updateClient, deactivateClient } from '../services/api'
import Modal from '../components/Modal'

const EMPTY = { full_name: '', id_number: '', phone: '', email: '', city: '', notes: '' }

export default function Clients() {
  const [clients,  setClients]  = useState([])
  const [loading,  setLoading]  = useState(true)
  const [query,    setQuery]    = useState('')
  const [modal,    setModal]    = useState(null)   // null | 'create' | {client}
  const [form,     setForm]     = useState(EMPTY)
  const [error,    setError]    = useState('')
  const [saving,   setSaving]   = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = query.length >= 2
        ? await searchClients(query)
        : await getClients()
      setClients(res.data)
    } finally { setLoading(false) }
  }, [query])

  useEffect(() => { load() }, [load])

  const openCreate = () => { setForm(EMPTY); setError(''); setModal('create') }
  const openEdit   = (c)  => { setForm({ ...c, notes: c.notes || '' }); setError(''); setModal(c) }
  const closeModal = ()   => setModal(null)

  const handleSave = async () => {
    setSaving(true); setError('')
    try {
      if (modal === 'create') {
        await createClient(form)
      } else {
        await updateClient(modal.id, form)
      }
      await load(); closeModal()
    } catch (e) {
      setError(e.response?.data?.detail || 'Error al guardar')
    } finally { setSaving(false) }
  }

  const handleDeactivate = async (id) => {
    if (!confirm('¿Desactivar este cliente?')) return
    await deactivateClient(id)
    await load()
  }

  const f = (field) => ({ value: form[field], onChange: (e) => setForm({ ...form, [field]: e.target.value }) })

  return (
    <div className="page">
      <div className="page-header flex-between">
        <div>
          <h2 className="page-title">Clientes</h2>
          <p className="page-subtitle">{clients.length} clientes activos</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ Nuevo cliente</button>
      </div>

      {/* Búsqueda */}
      <div className="mb-20">
        <input
          placeholder="Buscar por nombre, cédula o ciudad..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ maxWidth: 360 }}
        />
      </div>

      {/* Tabla */}
      {loading ? (
        <div className="loading">Cargando...</div>
      ) : clients.length === 0 ? (
        <div className="empty-state">Sin clientes. Crea el primero.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Cédula / NIT</th>
                <th>Teléfono</th>
                <th>Ciudad</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 500 }}>{c.full_name}</td>
                  <td style={{ fontFamily: 'var(--mono)', fontSize: 12 }}>{c.id_number}</td>
                  <td style={{ fontFamily: 'var(--mono)', fontSize: 12 }}>{c.phone || '—'}</td>
                  <td>{c.city || '—'}</td>
                  <td>
                    <div className="flex gap-8" style={{ justifyContent: 'flex-end' }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => openEdit(c)}>Editar</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDeactivate(c.id)}>Desactivar</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal crear/editar */}
      {modal && (
        <Modal
          title={modal === 'create' ? 'Nuevo cliente' : 'Editar cliente'}
          onClose={closeModal}
          footer={
            <>
              <button className="btn btn-secondary" onClick={closeModal}>Cancelar</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </>
          }
        >
          {error && <div className="error-msg">{error}</div>}
          <div className="two-col">
            <div className="form-group">
              <label>Nombre completo *</label>
              <input {...f('full_name')} />
            </div>
            <div className="form-group">
              <label>Cédula / NIT *</label>
              <input {...f('id_number')} />
            </div>
          </div>
          <div className="two-col">
            <div className="form-group">
              <label>Teléfono</label>
              <input {...f('phone')} />
            </div>
            <div className="form-group">
              <label>Ciudad</label>
              <input {...f('city')} />
            </div>
          </div>
          <div className="form-group">
            <label>Correo</label>
            <input type="email" {...f('email')} />
          </div>
          <div className="form-group">
            <label>Notas</label>
            <textarea {...f('notes')} />
          </div>
        </Modal>
      )}
    </div>
  )
}
