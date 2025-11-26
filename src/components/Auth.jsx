import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export default function Auth() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLogin, setIsLogin] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            let result;
            if (isLogin) {
                result = await supabase.auth.signInWithPassword({
                    email,
                    password,
                });
            } else {
                result = await supabase.auth.signUp({
                    email,
                    password,
                });
            }

            if (result.error) {
                setError(result.error.message);
            } else {
                console.log('Auth result:', result);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: 400, margin: '2rem auto' }}>
            <h2>{isLogin ? 'Σύνδεση' : 'Εγγραφή'}</h2>
            <form onSubmit={handleSubmit}>
                <div style={{ marginBottom: '1rem' }}>
                    <label>
                        Email
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            style={{ width: '100%' }}
                        />
                    </label>
                </div>
                <div style={{ marginBottom: '1rem' }}>
                    <label>
                        Κωδικός
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            style={{ width: '100%' }}
                        />
                    </label>
                </div>

                {error && (
                    <p style={{ color: 'red' }}>{error}</p>
                )}

                <button type="submit" disabled={loading}>
                    {loading
                        ? 'Παρακαλώ περίμενε...'
                        : isLogin
                            ? 'Σύνδεση'
                            : 'Εγγραφή'}
                </button>
            </form>

            <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                style={{ marginTop: '1rem' }}
            >
                {isLogin
                    ? 'Δεν έχεις λογαριασμό; Κάνε εγγραφή'
                    : 'Έχεις ήδη λογαριασμό; Σύνδεση'}
            </button>
        </div>
    );
}
