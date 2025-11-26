import { useEffect, useState } from 'react';
import { supabase } from './lib/supabaseClient';
import Auth from './components/Auth';
import Notes from './components/Notes';
import Todos from "./components/Todos";
import Calendar from "./components/Calendar";
import Reminders from './components/Reminders';




function App() {
  const [session, setSession] = useState(null);

  useEffect(() => {
    // Φέρνουμε το current session
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    // Ακούμε αλλαγές στο auth (login / logout)
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  if (!session) {
    return <Auth />;
  }

  return (
    <div style={{ padding: '1rem', maxWidth: '800px', margin: '0 auto' }}>
      <h1>Notes / To-Dos / Calendar / Reminders</h1>
      <p>Είσαι συνδεδεμένος ως: {session.user.email}</p>
      <button onClick={() => supabase.auth.signOut()}>
        Αποσύνδεση
      </button>

      {/* Προς το παρόν: μόνο Notes */}
      <Notes user={session.user} />

      <hr style={{ margin: '1.5rem 0' }} />

      {/* ✔ TODOS */}
      <Todos user={session.user} />

      <Calendar user={session.user} />

      <Reminders user={session.user} />
    </div>
  );
}

export default App;
