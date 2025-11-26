import { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";

function Reminders({ user }) {
    const [reminders, setReminders] = useState([]);
    const [title, setTitle] = useState("");
    const [remindAt, setRemindAt] = useState("");

    // Fetch reminders
    useEffect(() => {
        const load = async () => {
            const { data, error } = await supabase
                .from("reminders")
                .select("*")
                .eq("user_id", user.id)
                .order("remind_at", { ascending: true });

            if (!error) {
                setReminders(data);
            }
        };

        load();
    }, [user.id]);

    // INSERT a new reminder
    const addReminder = async () => {
        if (!title || !remindAt) return;

        const { error } = await supabase.from("reminders").insert({
            user_id: user.id,
            user_email: user.email,
            title,
            remind_at: remindAt,
            sent: false
        });

        if (error) {
            console.error(error);
            return;
        }

        setTitle("");
        setRemindAt("");
    };

    return (
        <div>
            <h2>🔔 Reminders</h2>

            <input
                type="text"
                placeholder="Τίτλος…"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
            />

            <input
                type="datetime-local"
                value={remindAt}
                onChange={(e) => setRemindAt(e.target.value)}
            />

            <button onClick={addReminder}>➕ Προσθήκη</button>

            <ul>
                {reminders.map((r) => (
                    <li key={r.id}>
                        {r.title} — {new Date(r.remind_at).toLocaleString()}
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default Reminders;
