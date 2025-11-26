import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

function Todos({ user }) {
    const [todos, setTodos] = useState([]);
    const [title, setTitle] = useState("");
    const [dueDate, setDueDate] = useState("");
    const [error, setError] = useState(null);

    // 1. Φέρνουμε τα todos του χρήστη
    useEffect(() => {
        const loadTodos = async () => {
            const { data, error } = await supabase
                .from("todos")
                .select("*")
                .eq("user_id", user.id)
                .order("created_at", { ascending: false });

            if (error) {
                console.error(error);
                setError(error.message);
            } else {
                setTodos(data);
            }
        };

        loadTodos();
    }, [user.id]);

    // 2. Realtime updates
    useEffect(() => {
        const channel = supabase
            .channel("todos-changes")
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "todos",
                    filter: `user_id=eq.${user.id}`,
                },
                (payload) => {
                    if (payload.eventType === "INSERT") {
                        setTodos((prev) => [payload.new, ...prev]);
                    } else if (payload.eventType === "UPDATE") {
                        setTodos((prev) =>
                            prev.map((t) => (t.id === payload.new.id ? payload.new : t))
                        );
                    } else if (payload.eventType === "DELETE") {
                        setTodos((prev) => prev.filter((t) => t.id !== payload.old.id));
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [user.id]);

    // 3. Προσθήκη νέου todo
    const handleAddTodo = async (e) => {
        e.preventDefault();
        setError(null);

        if (!title.trim()) {
            setError("Βάλε έναν τίτλο για το task.");
            return;
        }

        const { error } = await supabase.from("todos").insert({
            user_id: user.id,
            title,
            due_date: dueDate || null,
        });

        if (error) {
            console.error(error);
            setError(error.message);
        } else {
            setTitle("");
            setDueDate("");
        }
    };

    // 4. Toggle completed
    const toggleCompleted = async (todo) => {
        const { error } = await supabase
            .from("todos")
            .update({ is_completed: !todo.is_completed })
            .eq("id", todo.id);

        if (error) {
            console.error(error);
            setError(error.message);
        }
    };

    // 5. Διαγραφή
    const deleteTodo = async (id) => {
        const { error } = await supabase
            .from("todos")
            .delete()
            .eq("id", id);

        if (error) {
            console.error(error);
            setError(error.message);
        }
    };

    return (
        <div style={{ marginTop: "2rem" }}>
            <h2>To-Do List</h2>

            {error && <p style={{ color: "red" }}>{error}</p>}

            <form onSubmit={handleAddTodo} style={{ marginBottom: "1rem" }}>
                <input
                    type="text"
                    placeholder="Τίτλος task…"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    style={{ width: "100%", padding: "0.5rem", marginBottom: "0.5rem" }}
                />

                <input
                    type="datetime-local"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    style={{ width: "100%", padding: "0.5rem", marginBottom: "0.5rem" }}
                />

                <button type="submit">Προσθήκη</button>
            </form>

            <ul style={{ listStyle: "none", padding: 0 }}>
                {todos.map((todo) => (
                    <li
                        key={todo.id}
                        style={{
                            padding: "0.75rem",
                            border: "1px solid #ddd",
                            marginBottom: "0.5rem",
                            borderRadius: "8px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                        }}
                    >
                        <div>
                            <input
                                type="checkbox"
                                checked={todo.is_completed}
                                onChange={() => toggleCompleted(todo)}
                                style={{ marginRight: "0.75rem" }}
                            />

                            <span
                                style={{
                                    textDecoration: todo.is_completed ? "line-through" : "none",
                                    fontWeight: "bold",
                                }}
                            >
                                {todo.title}
                            </span>

                            {todo.due_date && (
                                <span style={{ marginLeft: "0.5rem", color: "#666" }}>
                                    (⏰ {new Date(todo.due_date).toLocaleString("el-GR")})
                                </span>
                            )}
                        </div>

                        <button onClick={() => deleteTodo(todo.id)}>Διαγραφή</button>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default Todos;
