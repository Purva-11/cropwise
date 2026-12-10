import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Disclaimer from '../components/Disclaimer'
import { apiUrl } from '../lib/api'

const filterCategories = [
  { id: 'all', label: 'All Activities', icon: 'list_alt' },
  { id: 'irrigated', label: 'Irrigated', icon: 'opacity' },
  { id: 'fertilized', label: 'Fertilized', icon: 'science' },
  { id: 'sprayed', label: 'Sprayed', icon: 'pest_control' },
  { id: 'sowed', label: 'Sowed', icon: 'psychiatry' },
]

export default function FieldLog() {
  const { t } = useTranslation()
  const [entries, setEntries] = useState([])
  const [activeFilter, setActiveFilter] = useState('all')
  const [showAddModal, setShowAddModal] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    fetch(apiUrl('/api/field-log'))
      .then(async (response) => {
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || 'Could not load field notes.')
        if (active) setEntries((data.entries || []).map((entry) => {
          const [title, ...description] = (entry.note || '').split('\n')
          return {
            id: entry.id,
            type: entry.action,
            color: ({ irrigated: 'bg-blue-500', fertilized: 'bg-amber-500', sprayed: 'bg-purple-500', sowed: 'bg-green-600' })[entry.action],
            date: entry.date,
            title: title || entry.action,
            desc: description.join('\n'),
            tags: entry.tags || [],
          }
        }))
      })
      .catch((err) => { if (active) setError(err.message) })
    return () => { active = false }
  }, [])

  // Form State
  const [newType, setNewType] = useState('irrigated')
  const [newTitle, setNewTitle] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [newTags, setNewTags] = useState('Plot A, 20 mm')

  const filteredEntries =
    activeFilter === 'all'
      ? entries
      : entries.filter((e) => e.type === activeFilter)

  const handleAddEntry = async (e) => {
    e.preventDefault()
    if (!newTitle.trim()) return

    const colorMap = {
      irrigated: 'bg-blue-500',
      fertilized: 'bg-amber-500',
      sprayed: 'bg-purple-500',
      sowed: 'bg-green-600',
    }

    setSaving(true)
    setError('')
    try {
      const response = await fetch(apiUrl('/api/field-log'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: newType,
          note: `${newTitle.trim()}${newDesc.trim() ? `\n${newDesc.trim()}` : ''}`,
          tags: newTags.split(',').map((s) => s.trim()).filter(Boolean),
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not save field note.')
      const entry = data.entry
      setEntries((previous) => [{
        id: entry.id,
        type: entry.action,
        color: colorMap[entry.action] || 'bg-cw-secondary',
        date: entry.date,
        title: newTitle.trim(),
        desc: newDesc.trim(),
        tags: entry.tags || [],
      }, ...previous])
      setShowAddModal(false)
      setNewTitle('')
      setNewDesc('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  // Count summaries
  const irrigatedCount = entries.filter((e) => e.type === 'irrigated').length
  const fertilizedCount = entries.filter((e) => e.type === 'fertilized').length
  const sprayedCount = entries.filter((e) => e.type === 'sprayed').length
  const sowedCount = entries.filter((e) => e.type === 'sowed').length

  return (
    <div className="px-4 py-4 sm:px-6 max-w-4xl mx-auto space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-cw-outline-variant">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-label-sm text-cw-on-surface-variant font-medium">Plot 4B Field Diary</span>
            </div>
            {error && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-body-sm text-red-800">{error}</div>}
            <h1 className="text-headline-md font-extrabold text-cw-primary mt-1">
              Field Activity & Input Log
            </h1>
            <p className="text-body-sm text-cw-on-surface-variant">
              Traceable records of irrigations, chemical sprays, fertilizer splits, and crop phenology events.
            </p>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 bg-cw-primary hover:bg-cw-primary-container text-white text-label-md font-bold rounded-xl flex items-center gap-2 transition-all shadow-sm self-start sm:self-center"
          >
            <span className="material-symbols-outlined text-lg">add_circle</span>
            <span>Add Log Entry</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 bg-white rounded-2xl border border-cw-outline-variant shadow-xs">
          <div className="flex items-center justify-between text-blue-600">
            <span className="text-label-sm font-bold text-cw-on-surface-variant">Irrigations</span>
            <span className="material-symbols-outlined text-lg">opacity</span>
          </div>
          <div className="text-2xl font-extrabold text-cw-primary mt-1">{irrigatedCount}</div>
          <span className="text-[11px] text-cw-on-surface-variant">Total events</span>
        </div>

        <div className="p-3.5 bg-white rounded-2xl border border-cw-outline-variant shadow-xs">
          <div className="flex items-center justify-between text-amber-600">
            <span className="text-label-sm font-bold text-cw-on-surface-variant">Fertilizer</span>
            <span className="material-symbols-outlined text-lg">science</span>
          </div>
          <div className="text-2xl font-extrabold text-cw-primary mt-1">{fertilizedCount}</div>
          <span className="text-[11px] text-cw-on-surface-variant">Doses applied</span>
        </div>

        <div className="p-3.5 bg-white rounded-2xl border border-cw-outline-variant shadow-xs">
          <div className="flex items-center justify-between text-purple-600">
            <span className="text-label-sm font-bold text-cw-on-surface-variant">Sprays</span>
            <span className="material-symbols-outlined text-lg">pest_control</span>
          </div>
          <div className="text-2xl font-extrabold text-cw-primary mt-1">{sprayedCount}</div>
          <span className="text-[11px] text-cw-on-surface-variant">Pest treatments</span>
        </div>

        <div className="p-3.5 bg-white rounded-2xl border border-cw-outline-variant shadow-xs">
          <div className="flex items-center justify-between text-green-700">
            <span className="text-label-sm font-bold text-cw-on-surface-variant">Sowing</span>
            <span className="material-symbols-outlined text-lg">psychiatry</span>
          </div>
          <div className="text-2xl font-extrabold text-cw-primary mt-1">{sowedCount}</div>
          <span className="text-[11px] text-cw-on-surface-variant">Plots planted</span>
        </div>
      </div>

      {/* Filter Chips Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {filterCategories.map((cat) => {
          const isActive = activeFilter === cat.id
          return (
            <button
              key={cat.id}
              onClick={() => setActiveFilter(cat.id)}
              className={`px-3.5 py-1.5 rounded-full text-label-md font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                isActive
                  ? 'bg-cw-primary text-white shadow-xs'
                  : 'bg-white hover:bg-cw-surface-container text-cw-on-surface border border-cw-outline-variant'
              }`}
            >
              <span className="material-symbols-outlined text-sm">{cat.icon}</span>
              <span>{cat.label}</span>
            </button>
          )
        })}
      </div>

      {/* Log Entries List */}
      <div className="space-y-3">
        {filteredEntries.length === 0 && <p className="bg-white rounded-xl border border-cw-outline-variant p-4 text-body-sm text-cw-on-surface-variant">No field activities recorded yet.</p>}
        {filteredEntries.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-2xl border border-cw-outline-variant p-4 sm:p-5 shadow-xs flex items-start gap-4 transition-all hover:shadow-sm"
          >
            {/* Color Accent Indicator Bar */}
            <div className={`w-1.5 self-stretch rounded-full ${item.color} flex-shrink-0`} />

            {/* Entry Content */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                <h3 className="text-body-md font-extrabold text-cw-on-surface">
                  {item.title}
                </h3>
                <span className="text-label-sm text-cw-on-surface-variant font-medium">
                  {new Date(item.date).toLocaleDateString()}
                </span>
              </div>

              <p className="text-body-sm text-cw-on-surface-variant leading-relaxed">
                {item.desc}
              </p>

              {/* Tags */}
              <div className="flex flex-wrap items-center gap-1.5 mt-3">
                {item.tags?.map((t, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-cw-surface-container text-cw-on-surface-variant border border-cw-outline-variant"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add Log Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-cw-outline-variant">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-cw-primary text-2xl">post_add</span>
                <h3 className="text-headline-sm font-bold text-cw-on-surface">Record Field Event</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-cw-on-surface-variant hover:text-cw-on-surface p-1"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleAddEntry} className="space-y-4">
              <div>
                <label className="block text-label-md text-cw-on-surface-variant mb-1">
                  Activity Category
                </label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-cw-outline-variant bg-cw-surface-container-lowest text-body-sm focus:outline-none focus:border-cw-primary"
                >
                  <option value="irrigated">Irrigation (Drip / Furrow)</option>
                  <option value="fertilized">Fertilizer Application</option>
                  <option value="sprayed">Crop Protection / Spray</option>
                  <option value="sowed">Sowing & Planting</option>
                </select>
              </div>

              <div>
                <label className="block text-label-md text-cw-on-surface-variant mb-1">
                  Activity Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Drip Fertigation with 19:19:19"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-cw-outline-variant bg-cw-surface-container-lowest text-body-sm focus:outline-none focus:border-cw-primary"
                />
              </div>

              <div>
                <label className="block text-label-md text-cw-on-surface-variant mb-1">
                  Description & Dosages
                </label>
                <textarea
                  rows={3}
                  placeholder="Enter details, equipment used, pump duration, weather conditions..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-cw-outline-variant bg-cw-surface-container-lowest text-body-sm focus:outline-none focus:border-cw-primary"
                />
              </div>

              <div>
                <label className="block text-label-md text-cw-on-surface-variant mb-1">
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Plot 4B, 25 kg, Drip"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-cw-outline-variant bg-cw-surface-container-lowest text-body-sm focus:outline-none focus:border-cw-primary"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-cw-outline-variant rounded-xl text-label-md font-bold text-cw-on-surface hover:bg-cw-surface-container"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-cw-primary text-white rounded-xl text-label-md font-bold hover:bg-cw-primary-container"
                >
                  {saving ? 'Saving…' : 'Save Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Disclaimer />
    </div>
  )
}
