import { useEffect, useState } from "react";
import { Sparkles, Clock3, RefreshCw, Compass } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../services/api";

export default function Recommendations() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const fetchRecommendations = async () => {
      try {
        const response = await api.get("/recommendations");
        if (active) setItems(response.data);
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.detail || "Could not load recommendations."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchRecommendations();

    return () => {
      active = false;
    };
  }, []);

  const refresh = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/recommendations");
      setItems(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Could not load recommendations."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="brand">✦ HABITVERSE</div>
        <nav>
          <Link className="nav-link" to="/dashboard">▦ Dashboard</Link>
          <Link className="nav-link" to="/screen-time">◷ Screen Time</Link>
          <Link className="nav-link" to="/habits">◎ My Habits</Link>
          <Link className="nav-link active" to="/recommendations">✧ Recommendations</Link>
          <Link className="nav-link" to="/onboarding">◉ My Profile</Link>
        </nav>
      </aside>
      <main className="dashboard-main">
        <header className="dashboard-header">
          <div><p className="eyebrow">SMALL STEPS, PERSONAL PROGRESS</p><h1>Recommendations</h1></div>
          <Sparkles size={34} />
        </header>
        <section className="welcome-section">
          <div><p className="eyebrow">YOUR PERSONAL WELLNESS GUIDE</p><h2>Ideas that fit your day.</h2><p>Suggestions are based on your profile, recorded screen time, and active habits.</p></div>
          <Compass size={48} />
        </section>
        <div className="recommendation-toolbar"><p className="muted">You can refresh these suggestions whenever your routine changes.</p><button className="secondary-button" onClick={refresh} disabled={loading}><RefreshCw size={16}/> Refresh</button></div>
        {error && <div className="error-message" role="alert">{error}</div>}
        {loading ? <p className="muted">Finding ideas for you...</p> : items.length === 0 ? <div className="content-card"><p>No recommendations yet. Complete your profile and add some activity to get started.</p></div> : <section className="recommendation-grid">{items.map((item) => <article className="content-card recommendation-card" key={item.id}><span className="recommendation-category">{item.category}</span><h3>{item.title}</h3><p>{item.description}</p><p className="recommendation-reason"><strong>Why this:</strong> {item.reason}</p><div className="recommendation-meta"><Clock3 size={16}/>{item.estimated_minutes} min</div><span className="recommendation-action">{item.action}</span></article>)}</section>}
      </main>
    </div>
  );
}
