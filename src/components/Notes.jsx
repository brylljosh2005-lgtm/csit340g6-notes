import { useState, useEffect, useRef, useContext, useMemo, useCallback } from 'react'
import NoteCard from './NoteCard.jsx'
import { SettingsContext } from '../SettingsContext.js'

const API_URL = import.meta.env.VITE_API_URL

function Notes() {
  const { largeText, setLargeText } = useContext(SettingsContext)
  const [notes, setNotes] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const [form, setForm] = useState(() => {
    const savedDraft = localStorage.getItem('draft')
    return savedDraft ? JSON.parse(savedDraft) : { title: '', body: '' }
  })
  const [search, setSearch] = useState('')
  const titleRef = useRef(null)

  useEffect(() => {
    fetch(`${API_URL}/notes`)
      .then((res) => {
        if (!res.ok) {
          throw new Error('Failed to load notes.')
        }
        return res.json()
      })
      .then((data) => {
        setError('')
        setNotes(data)
      })
      .catch((err) => {
        setError(err.message || 'Failed to load notes.')
      })
      .finally(() => {
        setIsLoading(false)
      })
  }, [])

  useEffect(() => {
    const id = setTimeout(() => {
      localStorage.setItem('draft', JSON.stringify(form))
    }, 1000)
    return () => clearTimeout(id)
  }, [form])

  useEffect(() => {
    titleRef.current?.focus()
  }, [])

  const handleChange = useCallback((e) => {
    const { name, value } = e.target
    setForm((prevForm) => ({
      ...prevForm,
      [name]: value,
    }))
  }, [])

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault()

      const trimmedTitle = form.title.trim()
      const trimmedBody = form.body.trim()

      if (!trimmedTitle || !trimmedBody) {
        return
      }

      setError('')

      try {
        const response = await fetch(`${API_URL}/notes`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: trimmedTitle, body: trimmedBody }),
        })

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}))
          throw new Error(errData.error || 'Failed to create note.')
        }

        const createdNote = await response.json()
        setNotes((prevNotes) => [...prevNotes, createdNote])
        setForm({ title: '', body: '' })
        titleRef.current?.focus()
      } catch (err) {
        setError(err.message || 'Failed to create note.')
      }
    },
    [form.title, form.body]
  )

  const handleDelete = useCallback(async (id) => {
    setError('')

    try {
      const response = await fetch(`${API_URL}/notes/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}))
        throw new Error(errData.error || 'Failed to delete note.')
      }

      setNotes((prevNotes) => prevNotes.filter((note) => note.id !== id))
    } catch (err) {
      setError(err.message || 'Failed to delete note.')
    }
  }, [])

  const filteredNotes = useMemo(
    () =>
      notes.filter((note) =>
        note.title.toLowerCase().includes(search.toLowerCase())
      ),
    [notes, search]
  )

  return (
    <div
      className={`grid min-h-screen grid-cols-[420px_1fr] ${largeText ? 'text-xl' : ''}`}
    >
      <aside className="sticky top-0 flex h-screen flex-col gap-5 bg-white px-8 py-9 shadow-[0_2px_4px_0_rgba(0,0,0,0.2),0_25px_50px_0_rgba(0,0,0,0.1)]">
        <h1 className="text-[72px] leading-none font-extralight text-[#b83f45]">
          notes
        </h1>

        <div>
          <p className="mb-2 text-[13px] font-normal tracking-wide text-[#949494]">
            SEARCH
          </p>
          <input
            placeholder="Search by title"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-[52px] w-full border border-[#e6e6e6] px-4 text-lg outline-none placeholder:text-black/40 placeholder:italic focus:border-[#cf7d7d]"
          />
        </div>

        <form onSubmit={handleSubmit} className="grid gap-3">
          <p className="text-[13px] font-normal tracking-wide text-[#949494]">
            NEW NOTE
          </p>
          <input
            ref={titleRef}
            name="title"
            placeholder="Title"
            value={form.title}
            onChange={handleChange}
            className="h-[52px] w-full border border-[#e6e6e6] px-4 text-lg outline-none placeholder:text-black/40 placeholder:italic focus:border-[#cf7d7d]"
          />
          <textarea
            name="body"
            placeholder="Write your note"
            value={form.body}
            onChange={handleChange}
            className="h-[120px] w-full resize-none border border-[#e6e6e6] px-4 py-3 text-lg outline-none placeholder:text-black/40 placeholder:italic focus:border-[#cf7d7d]"
          />
          <button
            type="submit"
            className="h-[50px] cursor-pointer bg-[#b83f45] text-[17px] font-normal text-white hover:bg-[#a33439]"
          >
            Add note
          </button>
        </form>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-[#666]">
          <input
            type="checkbox"
            checked={largeText}
            onChange={(e) => setLargeText(e.target.checked)}
            className="h-4 w-4 accent-[#b83f45]"
          />
          Large text
        </label>
      </aside>

      <section className="px-12 py-11">
        <h2 className="mb-6 text-3xl">All notes</h2>

        {error && (
          <p className="mb-4 text-base text-[#b83f45]">{error}</p>
        )}

        {isLoading && (
          <p className="mb-4 text-base text-[#949494]">Loading notes...</p>
        )}

        <ul className="grid grid-cols-3 items-start gap-5">
          {filteredNotes.map((note) => (
            <li
              key={note.id}
              className="relative min-h-32 bg-white px-6 py-5 shadow-[0_2px_4px_0_rgba(0,0,0,0.2),0_25px_50px_0_rgba(0,0,0,0.1)]"
            >
              <NoteCard title={note.title} body={note.body} />
              <button
                type="button"
                onClick={() => handleDelete(note.id)}
                className="absolute top-4 right-5 cursor-pointer text-[26px] leading-none text-[#949494] hover:text-[#c18585]"
              >
                ×
              </button>
            </li>
          ))}
        </ul>

        {!isLoading && filteredNotes.length === 0 && (
          <p className="text-lg text-[#949494]">No notes found</p>
        )}
      </section>
    </div>
  )
}

export default Notes