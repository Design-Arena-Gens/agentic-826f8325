import { useState, useRef } from 'react'
import { Plus, Trash2, Link2, Download, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import './App.css'

interface Note {
  id: string
  content: string
  x: number
  y: number
  color: string
  connections: string[]
}

function App() {
  const [notes, setNotes] = useState<Note[]>([])
  const [selectedNote, setSelectedNote] = useState<string | null>(null)
  const [connectMode, setConnectMode] = useState(false)
  const [connectFrom, setConnectFrom] = useState<string | null>(null)
  const [draggedNote, setDraggedNote] = useState<string | null>(null)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const canvasRef = useRef<HTMLDivElement>(null)

  const colors = [
    'bg-yellow-100 border-yellow-300',
    'bg-blue-100 border-blue-300',
    'bg-green-100 border-green-300',
    'bg-pink-100 border-pink-300',
    'bg-purple-100 border-purple-300',
    'bg-orange-100 border-orange-300',
  ]

  const addNote = () => {
    const newNote: Note = {
      id: Date.now().toString(),
      content: '',
      x: Math.random() * 60 + 20,
      y: Math.random() * 60 + 10,
      color: colors[Math.floor(Math.random() * colors.length)],
      connections: [],
    }
    setNotes([...notes, newNote])
    setSelectedNote(newNote.id)
  }

  const deleteNote = (id: string) => {
    setNotes(notes.filter(note => note.id !== id))
    if (selectedNote === id) setSelectedNote(null)
    setNotes(prevNotes =>
      prevNotes.map(note => ({
        ...note,
        connections: note.connections.filter(conn => conn !== id),
      }))
    )
  }

  const updateNoteContent = (id: string, content: string) => {
    setNotes(notes.map(note => (note.id === id ? { ...note, content } : note)))
  }

  const handleNoteClick = (id: string) => {
    if (connectMode) {
      if (connectFrom === null) {
        setConnectFrom(id)
      } else if (connectFrom !== id) {
        setNotes(
          notes.map(note =>
            note.id === connectFrom
              ? { ...note, connections: [...new Set([...note.connections, id])] }
              : note
          )
        )
        setConnectFrom(null)
        setConnectMode(false)
      }
    } else {
      setSelectedNote(id)
    }
  }

  const handleMouseDown = (e: React.MouseEvent, id: string) => {
    if (e.button !== 0) return
    const note = notes.find(n => n.id === id)
    if (!note) return
    
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const canvas = canvasRef.current?.getBoundingClientRect()
    if (!canvas) return

    setDraggedNote(id)
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    })
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!draggedNote || !canvasRef.current) return
    
    const canvas = canvasRef.current.getBoundingClientRect()
    const x = ((e.clientX - canvas.left - dragOffset.x) / canvas.width) * 100
    const y = ((e.clientY - canvas.top - dragOffset.y) / canvas.height) * 100

    setNotes(
      notes.map(note =>
        note.id === draggedNote
          ? { ...note, x: Math.max(0, Math.min(95, x)), y: Math.max(0, Math.min(90, y)) }
          : note
      )
    )
  }

  const handleMouseUp = () => {
    setDraggedNote(null)
  }

  const saveToFile = () => {
    const dataStr = JSON.stringify(notes, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'nabokovs-web.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  const loadFromFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string)
        setNotes(data)
        setSelectedNote(null)
      } catch (error) {
        alert('Error loading file')
      }
    }
    reader.readAsText(file)
  }

  const drawConnections = () => {
    const svgLines: JSX.Element[] = []
    notes.forEach(note => {
      note.connections.forEach(targetId => {
        const target = notes.find(n => n.id === targetId)
        if (!target) return

        const x1 = note.x + 8
        const y1 = note.y + 6
        const x2 = target.x + 8
        const y2 = target.y + 6

        svgLines.push(
          <line
            key={`${note.id}-${targetId}`}
            x1={`${x1}%`}
            y1={`${y1}%`}
            x2={`${x2}%`}
            y2={`${y2}%`}
            stroke="#94a3b8"
            strokeWidth="2"
            strokeDasharray="4"
            opacity="0.6"
          />
        )
      })
    })
    return svgLines
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-full px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-800">Nabokov's Web</h1>
              <p className="text-sm text-slate-600 mt-1">
                Create interconnected notes inspired by Nabokov's index card method
              </p>
            </div>
            <div className="flex gap-2">
              <Button onClick={addNote} className="gap-2">
                <Plus className="w-4 h-4" />
                Add Note
              </Button>
              <Button
                onClick={() => {
                  setConnectMode(!connectMode)
                  setConnectFrom(null)
                }}
                variant={connectMode ? 'default' : 'outline'}
                className="gap-2"
              >
                <Link2 className="w-4 h-4" />
                {connectMode ? 'Connecting...' : 'Connect'}
              </Button>
              <Button onClick={saveToFile} variant="outline" className="gap-2">
                <Download className="w-4 h-4" />
                Export
              </Button>
              <label htmlFor="file-upload">
                <Button variant="outline" className="gap-2" asChild>
                  <span>
                    <Upload className="w-4 h-4" />
                    Import
                  </span>
                </Button>
              </label>
              <input
                id="file-upload"
                type="file"
                accept=".json"
                onChange={loadFromFile}
                className="hidden"
              />
            </div>
          </div>
        </div>
      </header>

      {/* Canvas */}
      <div className="flex h-[calc(100vh-88px)]">
        <div
          ref={canvasRef}
          className="flex-1 relative overflow-hidden"
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
        >
          {/* Connection lines */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 1 }}>
            {drawConnections()}
          </svg>

          {/* Notes */}
          {notes.map(note => (
            <div
              key={note.id}
              className={`absolute cursor-move shadow-lg rounded-lg border-2 transition-transform hover:scale-105 ${note.color} ${
                selectedNote === note.id ? 'ring-4 ring-blue-400' : ''
              } ${connectFrom === note.id ? 'ring-4 ring-green-400' : ''}`}
              style={{
                left: `${note.x}%`,
                top: `${note.y}%`,
                width: '200px',
                zIndex: draggedNote === note.id ? 100 : 10,
              }}
              onClick={() => handleNoteClick(note.id)}
              onMouseDown={(e) => handleMouseDown(e, note.id)}
            >
              <div className="p-3">
                <div className="flex justify-between items-start mb-2">
                  <Badge variant="outline" className="text-xs">
                    {note.connections.length} link{note.connections.length !== 1 ? 's' : ''}
                  </Badge>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      deleteNote(note.id)
                    }}
                    className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-100"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <div className="text-sm text-slate-700 whitespace-pre-wrap break-words">
                  {note.content || 'Click to edit...'}
                </div>
              </div>
            </div>
          ))}

          {notes.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center">
              <Card className="max-w-md">
                <CardHeader>
                  <CardTitle>Welcome to Nabokov's Web</CardTitle>
                  <CardDescription>
                    Start creating your interconnected web of ideas inspired by Vladimir Nabokov's
                    famous index card writing method.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button onClick={addNote} className="w-full gap-2">
                    <Plus className="w-4 h-4" />
                    Create Your First Note
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* Editor Panel */}
        {selectedNote && (
          <div className="w-96 bg-white shadow-xl border-l overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-slate-800">Edit Note</h3>
                <Button
                  onClick={() => setSelectedNote(null)}
                  variant="ghost"
                  size="sm"
                >
                  Close
                </Button>
              </div>
              <Textarea
                value={notes.find(n => n.id === selectedNote)?.content || ''}
                onChange={(e) => updateNoteContent(selectedNote, e.target.value)}
                placeholder="Write your note here..."
                className="min-h-64 mb-4"
              />
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-slate-700">Connections</h4>
                {notes.find(n => n.id === selectedNote)?.connections.length === 0 ? (
                  <p className="text-sm text-slate-500">No connections yet</p>
                ) : (
                  <div className="space-y-1">
                    {notes
                      .find(n => n.id === selectedNote)
                      ?.connections.map(connId => {
                        const connNote = notes.find(n => n.id === connId)
                        return (
                          <div
                            key={connId}
                            className="text-sm p-2 bg-slate-50 rounded border flex justify-between items-center"
                          >
                            <span className="truncate">
                              {connNote?.content.slice(0, 40) || 'Empty note'}
                            </span>
                            <button
                              onClick={() => {
                                setNotes(
                                  notes.map(note =>
                                    note.id === selectedNote
                                      ? {
                                          ...note,
                                          connections: note.connections.filter(
                                            id => id !== connId
                                          ),
                                        }
                                      : note
                                  )
                                )
                              }}
                              className="text-red-500 hover:text-red-700 ml-2"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        )
                      })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Status bar */}
      {connectMode && (
        <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 bg-green-500 text-white px-6 py-3 rounded-full shadow-lg">
          {connectFrom
            ? 'Click on another note to create a connection'
            : 'Click on a note to start connecting'}
        </div>
      )}
    </div>
  )
}

export default App
