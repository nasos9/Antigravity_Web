// src/components/Notes.jsx
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

function Notes({ user }) {
    const [notes, setNotes] = useState([]);
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Φέρνουμε τις σημειώσεις από το Supabase
    useEffect(() => {
        const fetchNotes = async () => {
            setLoading(true);
            setError(null);

            const { data, error } = await supabase
                .from('notes')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (error) {
                console.error(error);
                setError(error.message);
            } else {
                setNotes(data || []);
            }

            setLoading(false);
        };

        fetchNotes();
    }, [user.id]);

    // Προσθήκη νέας σημείωσης
    const handleAddNote = async (e) => {
        e.preventDefault();

        if (!title.trim() && !content.trim()) return;

        setLoading(true);
        setError(null);

        const { data, error } = await supabase
            .from('notes')
            .insert([
                {
                    user_id: user.id,
                    title: title || null,
                    content: content || null,
                },
            ])
            .select()
            .single(); // να γυρίσει τη μία νέα γραμμή

        if (error) {
            console.error(error);
            setError(error.message);
        } else if (data) {
            // Βάζουμε τη νέα σημείωση πρώτη-πρώτη στη λίστα
            setNotes((prev) => [data, ...prev]);
            setTitle('');
            setContent('');
        }

        setLoading(false);
    };

    // Διαγραφή σημείωσης
    const handleDeleteNote = async (id) => {
        const ok = window.confirm('Θες σίγουρα να διαγράψεις αυτή τη σημείωση;');
        if (!ok) return;

        const { error } = await supabase
            .from('notes')
            .delete()
            .eq('id', id)
            .eq('user_id', user.id); // extra ασφάλεια

        if (error) {
            console.error(error);
            setError(error.message);
        } else {
            setNotes((prev) => prev.filter((n) => n.id !== id));
        }
    };

    return (
        <div style={{ maxWidth: 700, margin: '0 auto', padding: '1rem' }}>
            <h2>📝 Σημειώσεις</h2>

            {/* Φόρμα δημιουργίας */}
            <form onSubmit={handleAddNote} style={{ marginBottom: '1rem' }}>
                <div style={{ marginBottom: '0.5rem' }}>
                    <input
                        type="text"
                        placeholder="Τίτλος"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        style={{ width: '100%', padding: '0.5rem' }}
                    />
                </div>
                <div style={{ marginBottom: '0.5rem' }}>
                    <textarea
                        placeholder="Περιεχόμενο σημείωσης..."
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        rows={4}
                        style={{ width: '100%', padding: '0.5rem' }}
                    />
                </div>
                <button type="submit" disabled={loading}>
                    {loading ? 'Αποθήκευση...' : 'Προσθήκη σημείωσης'}
                </button>
            </form>

            {error && (
                <p style={{ color: 'red' }}>
                    Σφάλμα: {error}
                </p>
            )}

            {/* Λίστα σημειώσεων */}
            {loading && notes.length === 0 && <p>Φόρτωση σημειώσεων...</p>}

            {notes.length === 0 && !loading && <p>Δεν έχεις ακόμα σημειώσεις.</p>}

            <ul style={{ listStyle: 'none', padding: 0 }}>
                {notes.map((note) => (
                    <li
                        key={note.id}
                        style={{
                            border: '1px solid #ddd',
                            borderRadius: 8,
                            padding: '0.75rem',
                            marginBottom: '0.75rem',
                        }}
                    >
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <strong>{note.title || 'Χωρίς τίτλο'}</strong>
                            <button onClick={() => handleDeleteNote(note.id)}>
                                Διαγραφή
                            </button>
                        </div>
                        {note.content && (
                            <p style={{ marginTop: '0.5rem', whiteSpace: 'pre-wrap' }}>
                                {note.content}
                            </p>
                        )}
                        <small>
                            {note.created_at &&
                                new Date(note.created_at).toLocaleString('el-GR')}
                        </small>
                    </li>
                ))}
            </ul>
        </div>
    );

    // REALTIME listener
    useEffect(() => {
        const channel = supabase
            .channel('notes-changes')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'notes',
                    filter: `user_id=eq.${user.id}`,
                },
                (payload) => {
                    console.log("Realtime event:", payload);

                    if (payload.eventType === 'INSERT') {
                        setNotes((prev) => [payload.new, ...prev]);
                    }

                    if (payload.eventType === 'DELETE') {
                        setNotes((prev) => prev.filter((note) => note.id !== payload.old.id));
                    }

                    if (payload.eventType === 'UPDATE') {
                        setNotes((prev) =>
                            prev.map((note) =>
                                note.id === payload.new.id ? payload.new : note
                            )
                        );
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [user.id]);

}

export default Notes;