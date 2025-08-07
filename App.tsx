import React, { useState, useMemo } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { AuthForm } from './components/AuthForm';
import { NotesGrid } from './components/NotesGrid';
import { NoteEditor } from './components/NoteEditor';
import { DateFilter } from './components/DateFilter';
import { useAuth } from './hooks/useAuth';
import { useNotes } from './hooks/useNotes';
import { Note } from './types';

function App() {
  const { user, loading: authLoading, signUp, signIn, signOut } = useAuth();
  const { notes, loading: notesLoading, createNote, updateNote, deleteNote, getNotesForDate, getTodayNotes } = useNotes(user?.id || null);
  
  const [isSignUp, setIsSignUp] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editorLoading, setEditorLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [showTodayOnly, setShowTodayOnly] = useState(true);

  const filteredNotes = useMemo(() => {
    let notesToFilter = notes;
    
    // Apply date filtering
    if (showTodayOnly) {
      notesToFilter = getTodayNotes();
    } else {
      notesToFilter = getNotesForDate(selectedDate);
    }
    
    // Apply search filtering
    if (!searchQuery) return notesToFilter;
    
    const query = searchQuery.toLowerCase();
    return notesToFilter.filter(
      (note) =>
        note.title.toLowerCase().includes(query) ||
        note.content.toLowerCase().includes(query) ||
        note.tags.some((tag) => tag.toLowerCase().includes(query))
    );
  }, [notes, searchQuery, selectedDate, showTodayOnly, getNotesForDate, getTodayNotes]);

  const handleAuth = async (email: string, password: string) => {
    setAuthSubmitting(true);
    setAuthError(null);

    try {
      if (isSignUp) {
        await signUp(email, password);
      } else {
        await signIn(email, password);
      }
    } catch (error: any) {
      setAuthError(error.message);
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleNewNote = () => {
    setEditingNote(null);
    setShowEditor(true);
  };

  const handleEditNote = (note: Note) => {
    setEditingNote(note);
    setShowEditor(true);
  };

  const handleSaveNote = async (noteData: Partial<Note>) => {
    setEditorLoading(true);
    console.log('Saving note:', noteData);
    try {
      if (editingNote) {
        await updateNote(editingNote.id, noteData);
      } else {
        await createNote(noteData);
      }
      setShowEditor(false);
      setEditingNote(null);
    } catch (error) {
      console.error('Error saving note:', error);
      alert('Failed to save note. Please try again.');
    } finally {
      setEditorLoading(false);
    }
  };

  const handleDeleteNote = async (note: Note) => {
    if (window.confirm('Are you sure you want to delete this note?')) {
      try {
        await deleteNote(note.id);
      } catch (error) {
        console.error('Error deleting note:', error);
      }
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <Header
          user={null}
          onSignOut={() => {}}
          onNewNote={() => {}}
          searchQuery=""
          onSearchChange={() => {}}
        />
        
        <main className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md">
            <AuthForm
              isSignUp={isSignUp}
              onSubmit={handleAuth}
              loading={authSubmitting}
              error={authError}
            />
            
            <div className="text-center mt-6">
              <button
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setAuthError(null);
                }}
                className="text-emerald-400 hover:text-emerald-300 transition-colors duration-200"
              >
                {isSignUp
                  ? 'Already have an account? Sign in'
                  : "Don't have an account? Sign up"}
              </button>
            </div>
          </div>
        </main>
        
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header
        user={user}
        onSignOut={signOut}
        onNewNote={handleNewNote}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />
      
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-2">Your Notes</h2>
          <p className="text-gray-400">
            {showTodayOnly 
              ? 'Manage your daily thoughts and tasks'
              : 'Browse your notes by date'
            }
          </p>
        </div>

        <DateFilter
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          showTodayOnly={showTodayOnly}
          onToggleTodayOnly={setShowTodayOnly}
          totalNotes={notes.length}
          todayNotes={getTodayNotes().length}
        />

        <NotesGrid
          notes={filteredNotes}
          onNoteClick={handleEditNote}
          onEditNote={handleEditNote}
          onDeleteNote={handleDeleteNote}
          onNewNote={handleNewNote}
          loading={notesLoading}
        />
      </main>

      {showEditor && (
        <NoteEditor
          note={editingNote}
          onSave={handleSaveNote}
          onClose={() => {
            setShowEditor(false);
            setEditingNote(null);
          }}
          loading={editorLoading}
        />
      )}
      
      <Footer />
    </div>
  );
}

export default App;