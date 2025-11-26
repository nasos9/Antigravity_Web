import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

function Calendar({ user }) {
    const [events, setEvents] = useState([]);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [startTime, setStartTime] = useState("");
    const [endTime, setEndTime] = useState("");
    const [error, setError] = useState(null);

    // 1. Φέρνουμε τα events
    useEffect(() => {
        const loadEvents = async () => {
            const { data, error } = await supabase
                .from("events")
                .select("*")
                .eq("user_id", user.id)
                .order("starts_at", { ascending: true });

            if (error) {
                console.error(error);
                setError(error.message);
            } else {
                setEvents(data);
            }
        };

        loadEvents();
    }, [user.id]);

    // 2. Realtime
    useEffect(() => {
        const channel = supabase
            .channel("events-changes")
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "events",
                    filter: `user_id=eq.${user.id}`,
                },
                (payload) => {
                    if (payload.eventType === "INSERT") {
                        setEvents((prev) => [...prev, payload.new]);
                    } else if (payload.eventType === "UPDATE") {
                        setEvents((prev) =>
                            prev.map((ev) => (ev.id === payload.new.id ? payload.new : ev))
                        );
                    } else if (payload.eventType === "DELETE") {
                        setEvents((prev) => prev.filter((ev) => ev.id !== payload.old.id));
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [user.id]);

    // 3. Προσθήκη event
    const handleAddEvent = async (e) => {
        e.preventDefault();
        setError(null);

        if (!title.trim() || !startTime) {
            setError("Βάλε τίτλο και ημερομηνία έναρξης.");
            return;
        }

        const { error } = await supabase.from("events").insert({
            user_id: user.id,
            title,
            description,
            starts_at: startTime,
            ends_at: endTime || null,
        });

        if (error) {
            console.error(error);
            setError(error.message);
        } else {
            setTitle("");
            setDescription("");
            setStartTime("");
            setEndTime("");
        }
    };

    // 4. Διαγραφή
    const deleteEvent = async (id) => {
        const { error } = await supabase.from("events").delete().eq("id", id);

        if (error) {
            console.error(error);
            setError(error.message);
        }
    };

    return (
        <div style={{ marginTop: "2rem" }}>
            <h2>Calendar Events</h2>

            {error && <p style={{ color: "red" }}>{error}</p>}

            {/* Φόρμα δημιουργίας event */}
            <form onSubmit={handleAddEvent} style={{ marginBottom: "1rem" }}>
                <input
                    type="text"
                    placeholder="Τίτλος"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    style={{ width: "100%", padding: "0.5rem", marginBottom: "0.5rem" }}
                />
                <textarea
                    placeholder="Περιγραφή (προαιρετικό)"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    style={{ width: "100%", padding: "0.5rem", marginBottom: "0.5rem" }}
                />

                <label>Έναρξη:</label>
                <input
                    type="datetime-local"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    style={{ width: "100%", padding: "0.5rem", marginBottom: "0.5rem" }}
                />

                <label>Λήξη (προαιρετικό):</label>
                <input
                    type="datetime-local"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    style={{ width: "100%", padding: "0.5rem", marginBottom: "0.5rem" }}
                />

                <button type="submit">Προσθήκη event</button>
            </form>

            {/* Λίστα events */}
            {events.length === 0 && <p>Δεν έχεις events.</p>}

            <ul style={{ listStyle: "none", padding: 0 }}>
                {events.map((ev) => (
                    <li
                        key={ev.id}
                        style={{
                            border: "1px solid #ddd",
                            padding: "0.75rem",
                            borderRadius: "8px",
                            marginBottom: "0.5rem",
                        }}
                    >
                        <strong>{ev.title}</strong>
                        <p>{ev.description}</p>
                        <div>
                            🕒 {new Date(ev.starts_at).toLocaleString("el-GR")}
                            {ev.ends_at && (
                                <>
                                    {" "}
                                    → {new Date(ev.ends_at).toLocaleString("el-GR")}
                                </>
                            )}
                        </div>
                        <button
                            onClick={() => deleteEvent(ev.id)}
                            style={{ marginTop: "0.5rem" }}
                        >
                            Διαγραφή
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default Calendar;
