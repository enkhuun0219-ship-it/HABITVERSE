
import { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  Pencil,
  Check,
  Flame,
  Target,
  CalendarDays,
  X,
} from "lucide-react";
import api from "../services/api";

export default function Habits() {
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [frequency, setFrequency] = useState("daily");

  const [editingId, setEditingId] = useState(null);
  const [streaks, setStreaks] = useState({});
  const [completedIds, setCompletedIds] = useState([]);

  const fetchStreak = async (habitId) => {
    try {
      const response = await api.get(`/habits/${habitId}/streak`);

      setStreaks((previous) => ({
        ...previous,
        [habitId]: response.data.current_streak,
      }));

      if (response.data.last_completed_date === getToday()) {
        setCompletedIds((previous) =>
          previous.includes(habitId)
            ? previous
            : [...previous, habitId]
        );
      }
    } catch {
      setStreaks((previous) => ({
        ...previous,
        [habitId]: 0,
      }));
    }
  };

  const getToday = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  useEffect(() => {
    let active = true;

    const loadHabits = async () => {
      try {
        const response = await api.get("/habits");
        if (active) {
          setHabits(response.data);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.detail || "Could not load your habits."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadHabits();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    habits.forEach((habit) => {
      fetchStreak(habit.id);
    });
  }, [habits]);

  const resetForm = () => {
    setName("");
    setDescription("");
    setFrequency("daily");
    setEditingId(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!name.trim()) return;

    setSaving(true);
    setError("");

    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        frequency,
      };

      if (editingId) {
        const response = await api.put(
          `/habits/${editingId}`,
          {
            ...payload,
            is_active: true,
          }
        );

        setHabits((previous) =>
          previous.map((habit) =>
            habit.id === editingId ? response.data : habit
          )
        );
      } else {
        const response = await api.post("/habits", payload);

        setHabits((previous) => [...previous, response.data]);
      }

      resetForm();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Could not save your habit."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (habit) => {
    setEditingId(habit.id);
    setName(habit.name);
    setDescription(habit.description || "");
    setFrequency(habit.frequency);
  };

  const handleDelete = async (habitId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this habit?"
    );

    if (!confirmed) return;

    try {
      await api.delete(`/habits/${habitId}`);

      setHabits((previous) =>
        previous.filter((habit) => habit.id !== habitId)
      );

      setCompletedIds((previous) =>
        previous.filter((id) => id !== habitId)
      );
    } catch (err) {
      setError(
        err.response?.data?.detail || "Could not delete habit."
      );
    }
  };

  const handleComplete = async (habitId) => {
    if (completedIds.includes(habitId)) return;

    try {
      await api.post(`/habits/${habitId}/complete`);

      setCompletedIds((previous) => [...previous, habitId]);

      const response = await api.get(`/habits/${habitId}/streak`);

      setStreaks((previous) => ({
        ...previous,
        [habitId]: response.data.current_streak,
      }));
    } catch (err) {
      if (err.response?.status === 409) {
        setCompletedIds((previous) => [...previous, habitId]);
      } else {
        setError(
          err.response?.data?.detail || "Could not complete habit."
        );
      }
    }
  };

  const activeHabits = habits.filter((habit) => habit.is_active);
  const completedCount = activeHabits.filter((habit) =>
    completedIds.includes(habit.id)
  ).length;

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="brand">✦ HABITVERSE</div>

        <nav>
          <a className="nav-link" href="/dashboard">
            ▦ Dashboard
          </a>

          <a className="nav-link" href="/screen-time">
            ◷ Screen Time
          </a>

          <a className="nav-link active" href="/habits">
            ◎ My Habits
          </a>

          <a className="nav-link" href="/recommendations">
            ✧ Recommendations
          </a>

          <a className="nav-link" href="/onboarding">
            ◉ My Profile
          </a>
        </nav>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">BUILD BETTER ROUTINES</p>
            <h1>My Habits</h1>
          </div>
        </header>

        <section className="welcome-section">
          <div>
            <p className="eyebrow">YOUR DAILY JOURNEY</p>
            <h2>Small habits, big changes.</h2>
            <p>
              Every small action brings you closer to a better you.
            </p>
          </div>

          <Target size={48} />
        </section>

        <section className="stats-grid">
          <div className="stat-card">
            <Target />
            <p>Total Habits</p>
            <h2>{activeHabits.length}</h2>
            <span>Your active routines</span>
          </div>

          <div className="stat-card">
            <Check />
            <p>Completed Today</p>
            <h2>{completedCount}</h2>
            <span>Habits completed today</span>
          </div>

          <div className="stat-card">
            <Flame />
            <p>Best Current Streak</p>
            <h2>
              {activeHabits.length
                ? Math.max(
                    0,
                    ...activeHabits.map(
                      (habit) => streaks[habit.id] || 0
                    )
                  )
                : 0}{" "}
              days
            </h2>
            <span>Keep your momentum going</span>
          </div>

          <div className="stat-card">
            <CalendarDays />
            <p>Daily Progress</p>
            <h2>
              {activeHabits.length
                ? Math.round(
                    (completedCount / activeHabits.length) * 100
                  )
                : 0}
              %
            </h2>
            <span>Your progress today</span>
          </div>
        </section>

        {error && (
          <div className="content-card" role="alert">
            <p>{error}</p>
          </div>
        )}

        <section className="dashboard-bottom">
          <div className="content-card">
            <h3>{editingId ? "Edit habit" : "Create a new habit"}</h3>

            <p className="muted">
              Choose a small action you want to practice regularly.
            </p>

            <form onSubmit={handleSubmit} className="screen-time-form">
              <label>Habit name</label>

              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Read 20 minutes"
                maxLength={100}
                required
              />

              <label>Description</label>

              <input
                value={description}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                placeholder="Why is this habit important?"
                maxLength={500}
              />

              <label>Frequency</label>

              <select
                value={frequency}
                onChange={(event) => setFrequency(event.target.value)}
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>

              <button
                className="primary-button"
                type="submit"
                disabled={saving}
              >
                <Plus size={17} />
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save changes"
                    : "Add habit"}
              </button>

              {editingId && (
                <button
                  className="delete-button"
                  type="button"
                  onClick={resetForm}
                >
                  <X size={17} /> Cancel editing
                </button>
              )}
            </form>
          </div>

          <div className="content-card">
            <h3>Your habits</h3>

            <p className="muted">
              Track your daily progress and keep building consistency.
            </p>

            {loading ? (
              <p className="muted">Loading habits...</p>
            ) : habits.length === 0 ? (
              <p className="muted">
                No habits yet. Create your first habit!
              </p>
            ) : (
              habits.map((habit) => (
                <div className="screen-time-entry" key={habit.id}>
                  <div>
                    <strong>{habit.name}</strong>

                    {habit.description && (
                      <p className="muted">{habit.description}</p>
                    )}

                    <p className="muted">
                      {habit.frequency === "daily" ? "Daily" : "Weekly"}
                      {" · "}
                      {streaks[habit.id] || 0} day streak
                    </p>

                    {!habit.is_active && (
                      <span className="muted">Inactive</span>
                    )}
                  </div>

                  <div className="habit-actions">
                    {habit.is_active && (
                      <button
                        className="primary-button"
                        type="button"
                        disabled={completedIds.includes(habit.id)}
                        onClick={() => handleComplete(habit.id)}
                      >
                        <Check size={16} />
                        {completedIds.includes(habit.id)
                          ? "Done"
                          : "Complete"}
                      </button>
                    )}

                    <button
                      className="delete-button"
                      type="button"
                      onClick={() => handleEdit(habit)}
                      aria-label={`Edit ${habit.name}`}
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      className="delete-button"
                      type="button"
                      onClick={() => handleDelete(habit.id)}
                      aria-label={`Delete ${habit.name}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
