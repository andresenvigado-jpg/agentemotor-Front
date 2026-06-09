import { useState, useEffect, useCallback } from 'react'
import { getPolicies, getClients, createPolicy, renewPolicy } from '../services/api'
import Modal from '../components/Modal'
import StatusBadge from '../components/StatusBadge'

const STATUSES = [
  { value: '',                    label: 'Todas' },
  { value: 'active',              label: 'Vigentes' },
  { value: 'expiring_soon',       label: 'Por vencer' },
  { value: 'in_renewal_window',   label: 'En ventana' },
  { value: 'lost',                label: 'Perdidas' },
  { value: 'renewed',             label: 'Renovadas' },
]

const TYPES = ['auto', 'hogar', 'vida', 'salud', 'otros']

const EMPTY_POLICY  = { client_id: '', policy_type: 'auto', policy_number: '', insurer: '', expiry_date: '', premium: '' }
const EMPTY_RENEWAL = { new_expiry: '', new_premium: '', insurer: '', notes: '' }

export default function Policies() {
  const [policies,  setPolicies]  = useState([])
  const [clients,   setClients]   = useState([])
  const [status,    setStatus]    = useState('')
  const [loading,   setLoading]   = useState(true)
  const [modal,     setModal]     = useState(null)   // null | 'create' | {policy} para renovar
  const [form,      setForm]      = useState(EMPTY_POLICY)
  const [renewal,   setRenewal]   = useState(EMPTY_RENEWAL)
  const [error,     setError]     = useState('')
  const [saving,    setSaving]    = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await getPolicies(status)
    setPolicies(res.data)
    setLoading(false)
  }, [status])

  useEffect(() => { load() }, [load])
  useEffect(() => { getClients().then((r) => setClients(r.data)) }, [])

  const openCreate = () => { setForm(EMPTY_POLICY); setError(''); setModal('create') }
  const openRenew  = (p) => { setRenewal({ ...EMPTY_RENEWAL, insurer: p.insurer }); setError(''); setModal(p) }
  const closeModal = ()  => setModal(null)

  const handleCreate = async () => {
    setSaving(true); setError('')
    try {
      await createPolicy({ ...form, client_id: Number(form.client_id), premium: form.premium ? Number(form.premium) : null })
      await load(); closeModal()
    } catch (e) { setError(e.response?.data?.detail || 'Error al guardar') }
    finally { setSaving(false) }
  }

  const handleRenew = async () => {
    setSaving(true); setError('')
    try {
      await renewPolicy(modal.id, { ...renewal, policy_id: modal.id, new_premium: renewal.new_premium ? Number(renewal.new_premium) : null })
      await load(); closeModal()
    } catch (e) { setError(e.response?.data?.detail || 'Error al renovar') }
    finally { setSaving(false) }
  }

  const fp = (field) => ({ value: form[field],    onChange: (e) => setForm({ ...form, [field]: e.target.value }) })
  const fr = (field) => ({ value: renewal[field], onChange: (e) => setRenewal({ ...renewal, [field]: e.target.value }) })

  return (
    <div className="page">
      <div className="page-header flex-between">
        <div>
          <h2 className="page-title">Pólizas</h2>
          <p className="page-subtitle">{policies.length} pólizas</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ Nueva póliza</button>
      </div>

      {/* Filtros */}
      <div className="flex gap-8 mb-20">
        {STATUSES.map((s) => (
          <button
            key={s.value}
            className={`btn btn-sm ${status === s.value ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setStatus(s.value)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Tabla */}
      {loading ? (
        <div className="loading">Cargando...</div>
      ) : policies.length === 0 ? (
        <div className="empty-state">Sin pólizas para este filtro.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Número</th>
                <th>Tipo</th>
                <th>Aseguradora</th>
                <th>Vencimiento</th>
                <th>Días</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {policies.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontFamily: 'var(--mono)', fontSize: 12 }}>{p.policy_number}</td>
                  <td style={{ textTransform: 'capitalize' }}>{p.policy_type}</td>
                  <td>{p.insurer}</td>
                  <td style={{ fontFamily: 'var(--mono)', fontSize: 12 }}>{p.expiry_date}</td>
                  <td>
                    <span style={{
                      fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 600,
                      color: p.days_to_expiry < 0 ? 'var(--window)' : p.days_to_expiry <= 30 ? 'var(--expiring)' : 'var(--muted)'
                    }}>
                      {p.days_to_expiry > 0 ? `${p.days_to_expiry}d` : `${Math.abs(p.days_to_expiry)}d vencida`}
                    </span>
                  </td>
                  <td><StatusBadge status={p.status} /></td>
                  <td>
                    {(p.status === 'expiring_soon' || p.status === 'in_renewal_window') && (
                      <button className="btn btn-secondary btn-sm" onClick={() => openRenew(p)}>
                        Renovar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal nueva póliza */}
      {modal === 'create' && (
        <Modal
          title="Nueva póliza"
          onClose={closeModal}
          footer={
            <>
              <button className="btn btn-secondary" onClick={closeModal}>Cancelar</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </>
          }
        >
          {error && <div className="error-msg">{error}</div>}
          <div className="form-group">
            <label>Cliente *</label>
            <select {...fp('client_id')}>
              <option value="">Seleccionar cliente...</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.full_name} — {c.id_number}</option>)}
            </select>
          </div>
          <div className="two-col">
            <div className="form-group">
              <label>Número de póliza *</label>
              <input {...fp('policy_number')} placeholder="POL-2024-001" />
            </div>
            <div className="form-group">
              <label>Tipo *</label>
              <select {...fp('policy_type')}>
                {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div className="two-col">
            <div className="form-group">
              <label>Aseguradora *</label>
              <input {...fp('insurer')} placeholder="Sura, Bolívar..." />
            </div>
            <div className="form-group">
              <label>Prima (COP)</label>
              <input type="number" {...fp('premium')} placeholder="1200000" />
            </div>
          </div>
          <div className="form-group">
            <label>Fecha de vencimiento *</label>
            <input type="date" {...fp('expiry_date')} />
          </div>
        </Modal>
      )}

      {/* Modal renovar póliza */}
      {modal && modal !== 'create' && (
        <Modal
          title={`Renovar póliza ${modal.policy_number}`}
          onClose={closeModal}
          footer={
            <>
              <button className="btn btn-secondary" onClick={closeModal}>Cancelar</button>
              <button className="btn btn-primary" onClick={handleRenew} disabled={saving}>
                {saving ? 'Renovando...' : 'Confirmar renovación'}
              </button>
            </>
          }
        >
          {error && <div className="error-msg">{error}</div>}
          <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 16 }}>
            Vencimiento actual: <strong style={{ fontFamily: 'var(--mono)' }}>{modal.expiry_date}</strong>
            <span style={{ marginLeft: 8 }}><StatusBadge status={modal.status} /></span>
          </p>
          <div className="two-col">
            <div className="form-group">
              <label>Nueva fecha de vencimiento *</label>
              <input type="date" {...fr('new_expiry')} />
            </div>
            <div className="form-group">
              <label>Nueva prima (COP)</label>
              <input type="number" {...fr('new_premium')} />
            </div>
          </div>
          <div className="form-group">
            <label>Aseguradora</label>
            <input {...fr('insurer')} />
          </div>
          <div className="form-group">
            <label>Notas</label>
            <textarea {...fr('notes')} placeholder="Condiciones pactadas, descuentos..." />
          </div>
        </Modal>
      )}
    </div>
  )
}
