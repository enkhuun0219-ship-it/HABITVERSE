
import { useEffect, useState } from "react";
import {
  Clock,
  Smartphone,
  Monitor,
  Plus,
  Trash2,
} from "lucide-react";
import api from "../services/api";

export default function ScreenTime() {
  const [entries, setEntries] = useState([]);
  const [appName, setAppName] = useState("");
  const [device, setDevice] = useState("phone");
  const [hours, setHours] = useState("0");
  const [minutes, setMinutes] = useState("30");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [today] = useState(
    () => new Date().toLocaleDateString("en-CA")
  );

  // Convert API data into frontend format
  const formatEntry = (entry) => ({
    id: entry.id,
    appName: entry.app_name,
    device: entry.device,
    durationMinutes: entry.duration_minutes,
    usageDate: entry.usage_date,
  });

  // Load today's screen time after the initial render.
  useEffect(() => {
    let active = true;

    const fetchEntries = async () => {
      try {
        const response = await api.get("/screen-time", {
          params: { usage_date: today },
        });

        if (active) {
          setEntries(response.data.map(formatEntry));
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.detail ||
              "Could not load screen time records."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchEntries();

    return () => {
      active = false;
    };
  }, [today]);

  const totalMinutes = entries.reduce(
    (total, entry) => total + entry.durationMinutes,
    0
  );

  const phoneEntries = entries.filter(
    (entry) => entry.device === "phone"
  ).length;

  const computerEntries = entries.filter(
    (entry) => entry.device === "computer"
  ).length;

  const formatTime = (total) =>
    `${Math.floor(total / 60)}h ${total % 60}m`;

  // Add screen time record
  const addEntry = async (e) => {
    e.preventDefault();

    const duration = Number(hours) * 60 + Number(minutes);

    if (!appName.trim()) {
      setError("Please enter an app or activity name.");
      return;
    }

    if (duration <= 0 || duration > 1440) {
      setError("Duration must be between 1 and 1440 minutes.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const response = await api.post("/screen-time", {
        app_name: appName.trim(),
        device,
        duration_minutes: duration,
        usage_date: today,
      });

      setEntries((previous) => [
        formatEntry(response.data),
        ...previous,
      ]);

      setAppName("");
      setHours("0");
      setMinutes("30");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Could not save screen time record."
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete screen time record
  const deleteEntry = async (id) => {
    try {
      setError("");

      await api.delete(`/screen-time/${id}`);

      setEntries((previous) =>
        previous.filter((entry) => entry.id !== id)
      );
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Could not delete screen time record."
      );
    }
  };

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="brand">✦ HABITVERSE</div>

        <nav>
          <a className="nav-link" href="/dashboard">
            ▦ Dashboard
          </a>
          <a className="nav-link active" href="/screen-time">
            ◷ Screen Time
          </a>
          <a className="nav-link" href="/habits">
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
            <p className="eyebrow">
              UNDERSTAND YOUR DIGITAL LIFE
            </p>
            <h1>Screen Time</h1>
          </div>
        </header>

        <section className="welcome-section">
          <div>
            <p className="eyebrow">YOUR DAILY USAGE</p>
            <h2>Make your screen time meaningful.</h2>
            <p>
              Track where your time goes and build healthier habits.
            </p>
          </div>
          <Clock size={48} />
        </section>

        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}

        <section className="stats-grid">
          <div className="stat-card">
            <Clock />
            <p>Total Screen Time</p>
            <h2>{formatTime(totalMinutes)}</h2>
            <span>Recorded usage today</span>
          </div>

          <div className="stat-card">
            <Smartphone />
            <p>Phone Entries</p>
            <h2>{phoneEntries}</h2>
            <span>Phone app records</span>
          </div>

          <div className="stat-card">
            <Monitor />
            <p>Computer Entries</p>
            <h2>{computerEntries}</h2>
            <span>Computer app records</span>
          </div>

          <div className="stat-card">
            <Clock />
            <p>Recorded Apps</p>
            <h2>{entries.length}</h2>
            <span>Apps and activities</span>
          </div>
        </section>

        <section className="dashboard-bottom">
          <div className="content-card">
            <h3>Add screen time</h3>
            <p className="muted">
              Enter how long you used an app today.
            </p>

            <form onSubmit={addEntry} className="screen-time-form">
              <label>App or activity</label>
              <input
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                placeholder="e.g. Instagram, YouTube, Study"
                maxLength={100}
                required
              />

              <label>Device</label>
              <select
                value={device}
                onChange={(e) => setDevice(e.target.value)}
              >
                <option value="phone">Phone</option>
                <option value="computer">Computer</option>
              </select>

              <div className="time-inputs">
                <div>
                  <label>Hours</label>
                  <input
                    type="number"
                    min="0"
                    max="24"
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label>Minutes</label>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={minutes}
                    onChange={(e) => setMinutes(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button
                className="primary-button"
                type="submit"
                disabled={saving}
              >
                <Plus size={17} />
                {saving ? "Saving..." : "Add record"}
              </button>
            </form>
          </div>

          <div className="content-card">
            <h3>Today's activity</h3>
            <p className="muted">
              Your recorded screen time will appear here.
            </p>

            {loading ? (
              <p className="muted">Loading records...</p>
            ) : entries.length === 0 ? (
              <p className="muted">
                No records yet. Add your first activity.
              </p>
            ) : (
              entries.map((entry) => (
                <div className="screen-time-entry" key={entry.id}>
                  <div>
                    <strong>{entry.appName}</strong>
                    <p className="muted">
                      {entry.device === "phone" ? "Phone" : "Computer"}
                    </p>
                    <span>
                      {formatTime(entry.durationMinutes)}
                    </span>
                  </div>

                  <button
                    className="delete-button"
                    type="button"
                    onClick={() => deleteEntry(entry.id)}
                    aria-label={`Delete ${entry.appName}`}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
