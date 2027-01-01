import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Archive, Calendar, Pencil, Plus, Search, Tag, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmDialog } from '../components/shared/ConfirmDialog';
import { CategoryManagerModal } from '../features/habits/CategoryManagerModal';
import { NoteFormModal } from '../features/notes/NoteFormModal';
import { filterNotes, formatMoodLabel } from '../features/notes/noteUtils';
import { useAuth } from '../hooks/useAuth';
import { formatShortDate, getLocalTodayString } from '../lib/dates';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../services/categories';
import {
  archiveNote,
  createNote,
  deleteNote,
  listNotes,
  updateNote,
} from '../services/notes';

const NOTE_CATEGORY_SCOPES = [
  { value: 'note', label: 'Notes only' },
  { value: 'general', label: 'General (shared)' },
];

export function NotesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const today = getLocalTodayString();

  const [notes, setNotes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [typeFilter, setTypeFilter] = useState('all'); // all | note | journal
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [defaultModalType, setDefaultModalType] = useState('note');
  const [defaultModalDate, setDefaultModalDate] = useState(today);
  const [editingNote, setEditingNote] = useState(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setError('');
    const [notesRes, catsRes] = await Promise.all([
      listNotes(),
      listCategories({ scopes: ['note', 'general'] }),
    ]);
    if (notesRes.error) setError(notesRes.error.message || 'Failed to load notes.');
    else setNotes(notesRes.data);

    if (catsRes.error) setError(catsRes.error.message || 'Failed to load categories.');
    else setCategories(catsRes.data);
  }, []);

  useEffect(() => {
    let active = true;
    const run = async () => {
      setLoading(true);
      await loadData();
      if (active) setLoading(false);
    };
    run();
    return () => {
      active = false;
    };
  }, [loadData]);

  // Support deep link from Today dashboard's Daily Reflection card (?new=journal&date=YYYY-MM-DD)
  const newParam = searchParams.get('new');
  const dateParam = searchParams.get('date');
  const isDeepLinkedNewJournal = newParam === 'journal';
  const showNoteModal = modalOpen || isDeepLinkedNewJournal;

  const categoriesById = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

  const visibleNotes = useMemo(
    () => filterNotes(notes, { typeFilter, categoryFilter, search }),
    [notes, typeFilter, categoryFilter, search],
  );

  const openCreate = (type = 'note') => {
    setEditingNote(null);
    setDefaultModalType(type);
    setDefaultModalDate(today);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingNote(null);
    if (isDeepLinkedNewJournal) setSearchParams({});
  };

  const handleSave = async (payload) => {
    setError('');
    if (editingNote) {
      const { data, error: err } = await updateNote(editingNote.id, payload);
      if (err) return { error: err };
      setNotes((prev) => prev.map((n) => (n.id === data.id ? data : n)));
      return { data };
    }
    const { data, error: err } = await createNote({ userId: user.id, ...payload });
    if (err) return { error: err };
    setNotes((prev) => [data, ...prev]);
    return { data };
  };

  const handleArchive = async (note) => {
    setError('');
    const { error: err } = await archiveNote(note.id);
    if (err) {
      setError(err.message || 'Could not archive entry.');
      return;
    }
    setNotes((prev) => prev.filter((n) => n.id !== note.id));
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setError('');
    setDeleting(true);
    const { error: err } = await deleteNote(deleteTarget.id);
    setDeleting(false);
    if (err) {
      setError(err.message || 'Could not delete entry.');
      return;
    }
    setNotes((prev) => prev.filter((n) => n.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const handleCreateCategory = async ({ name, scope, color }) => {
    const { data, error: err } = await createCategory({ userId: user.id, name, scope, color });
    if (err) return { error: err };
    setCategories((prev) => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
    return { data };
  };

  const handleUpdateCategory = async (id, updates) => {
    const { data, error: err } = await updateCategory(id, updates);
    if (err) return { error: err };
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? data : c)).sort((a, b) => a.name.localeCompare(b.name)),
    );
    return { data };
  };

  const handleDeleteCategory = async (id) => {
    const { error: err } = await deleteCategory(id);
    if (err) return { error: err };
    setCategories((prev) => prev.filter((c) => c.id !== id));
    setNotes((prev) => prev.map((n) => (n.category_id === id ? { ...n, category_id: null } : n)));
    return { error: null };
  };

  return (
    <div className="opp-stack">
      <PageHeader
        title="Notes & Journal"
        subtitle="Quick notes, daily journal entries, and reflections."
        action={
          <div className="header-actions">
            <button type="button" className="btn" onClick={() => setCategoryModalOpen(true)}>
              <Tag size={15} />
              <span>Categories</span>
            </button>
            <button type="button" className="btn" onClick={() => openCreate('journal')}>
              <Plus size={15} />
              <span>Journal entry</span>
            </button>
            <button type="button" className="btn btn-primary" onClick={() => openCreate('note')}>
              <Plus size={16} />
              <span>New note</span>
            </button>
          </div>
        }
      />

      {error && (
        <div className="error-box" role="alert">
          {error}
        </div>
      )}

      <div className="opp-filters">
        <div className="segmented-tabs" role="tablist" aria-label="Filter entries">
          {[
            { value: 'all', label: `All (${notes.length})` },
            { value: 'note', label: 'Notes' },
            { value: 'journal', label: 'Journal' },
          ].map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={typeFilter === item.value}
              className={`segmented-tab${typeFilter === item.value ? ' active' : ''}`}
              onClick={() => setTypeFilter(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="header-actions" style={{ flex: '1', justifyContent: 'flex-end' }}>
          <div className="search-field">
            <Search size={14} className="search-icon" aria-hidden="true" />
            <input
              type="search"
              className="input search-input"
              placeholder="Search notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search notes and journal entries"
            />
          </div>

          {categories.length > 0 && (
            <select
              className="input opp-filter-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {loading ? (
        <Card>
          <p className="card-body">Loading notes...</p>
        </Card>
      ) : visibleNotes.length === 0 ? (
        <Card>
          <EmptyState
            message={
              notes.length === 0
                ? 'No notes or journal entries yet.'
                : 'No entries match your filters.'
            }
            hint="Capture quick notes or a daily reflection with an optional mood check-in."
          />
        </Card>
      ) : (
        <div className="notes-grid">
          {visibleNotes.map((note) => {
            const category = note.category_id ? categoriesById.get(note.category_id) : null;
            return (
              <article key={note.id} className="card note-card">
                <div className="project-card-top">
                  <div style={{ minWidth: 0 }}>
                    <div className="project-name-row">
                      <h2 className="card-title">
                        {note.title || (note.entry_type === 'journal' ? 'Journal entry' : 'Untitled note')}
                      </h2>
                      <span className={`opp-type-badge${note.entry_type === 'journal' ? ' journal-badge' : ''}`}>
                        {note.entry_type === 'journal' ? 'Journal' : 'Note'}
                      </span>
                      {note.mood && (
                        <span className="opp-type-badge mood-badge">
                          {formatMoodLabel(note.mood)}
                        </span>
                      )}
                    </div>
                    <div className="task-meta" style={{ marginTop: '4px' }}>
                      <span className="task-meta-item tabular-nums">
                        <Calendar size={12} />
                        <span>{formatShortDate(note.entry_date)}</span>
                      </span>
                      {category && (
                        <span className="habit-cat-chip">
                          <span
                            className="category-dot"
                            style={{ backgroundColor: category.color || '#8a857d' }}
                            aria-hidden="true"
                          />
                          {category.name}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="row-actions">
                    <button
                      type="button"
                      className="row-icon-btn"
                      onClick={() => {
                        setEditingNote(note);
                        setModalOpen(true);
                      }}
                      aria-label={`Edit ${note.title || 'entry'}`}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      className="row-icon-btn"
                      onClick={() => handleArchive(note)}
                      aria-label={`Archive ${note.title || 'entry'}`}
                    >
                      <Archive size={14} />
                    </button>
                    <button
                      type="button"
                      className="row-icon-btn danger"
                      onClick={() => setDeleteTarget(note)}
                      aria-label={`Delete ${note.title || 'entry'}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {note.content && <p className="note-content">{note.content}</p>}
              </article>
            );
          })}
        </div>
      )}

      {showNoteModal && (
        <NoteFormModal
          key={editingNote ? editingNote.id : isDeepLinkedNewJournal ? `deep-${dateParam || today}` : `new-${defaultModalType}`}
          editingNote={editingNote}
          defaultType={isDeepLinkedNewJournal ? 'journal' : defaultModalType}
          defaultDate={isDeepLinkedNewJournal ? dateParam || today : defaultModalDate}
          categories={categories}
          onClose={closeModal}
          onSubmit={handleSave}
        />
      )}

      {categoryModalOpen && (
        <CategoryManagerModal
          categories={categories}
          title="Note Categories"
          defaultScope="note"
          scopeOptions={NOTE_CATEGORY_SCOPES}
          emptyMessage="No note categories yet."
          onClose={() => setCategoryModalOpen(false)}
          onCreate={handleCreateCategory}
          onUpdate={handleUpdateCategory}
          onDelete={handleDeleteCategory}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete entry"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.title || 'this entry'}"? Use Archive if you prefer to keep a record.`
            : ''
        }
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
