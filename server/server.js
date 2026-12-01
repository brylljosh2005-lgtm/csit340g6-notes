import express from 'express'
import cors from 'cors'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY
)

const app = express()
app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175'] }))
app.use(express.json())

app.get('/notes', async (req, res) => {
  const { data, error } = await supabase.from('notes').select().order('id')
  if (error) {
    return res.status(500).json({ error: error.message })
  }
  res.json(data)
})

app.post('/notes', async (req, res) => {
  const { title, body } = req.body

  if (!title?.trim() || !body?.trim()) {
    return res.status(400).json({ error: 'Title and body are required.' })
  }

  const { data, error } = await supabase
    .from('notes')
    .insert([{ title: title.trim(), body: body.trim() }])
    .select()
    .single()

  if (error) {
    return res.status(500).json({ error: error.message })
  }

  res.status(201).json(data)
})

app.delete('/notes/:id', async (req, res) => {
  const { id } = req.params

  const { data, error } = await supabase
    .from('notes')
    .delete()
    .eq('id', id)
    .select()

  if (error) {
    return res.status(500).json({ error: error.message })
  }

  if (!data || data.length === 0) {
    return res.status(404).json({ error: 'Note not found.' })
  }

  res.status(200).json({ deleted: data[0] })
})

app.listen(3000, (error) => {
  if (error) throw error
  console.log('Server running at http://localhost:3000')
})