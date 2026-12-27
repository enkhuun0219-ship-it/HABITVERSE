
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  Clock,
  Target,
  TrendingUp,
  Flame,
  LogOut,
  Sparkles,
  UserRound,
  Heart,
  CalendarClock,
  Pencil,
  Check,
} from "lucide-react";
import api from "../services/api";

const ageGroupLabels = {
  under_18: "Under 18",
  "18_24": "18–24",
  "25_34": "25–34",
  "35_44": "35–44",
  "45_plus": "45+",
  prefer_not_to_say: "Prefer not to say",
};

const getToday = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");

  const [screenTime, setScreenTime] = useState([]);
  const [screenTimeLoading, setScreenTimeLoading] = useState(true);
  const [screenTimeError, setScreenTimeError] = useState("");

  const [habits, setHabits] = useState([]);
  const [habitStreaks, setHabitStreaks] = useState({});
  const [habitsLoading, setHabitsLoading] = useState(true);
  const [habitsError, setHabitsError] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get("/users/me/profile");
        setProfile(response.data);
        setProfileError("");
      } catch (error) {
        if (error.response?.status === 404) {
          setProfile(null);
          setProfileError(
            "Your profile has not been completed yet."
          );
        } else {
          setProfileError(
            "Could not load your profile. Please try again."
          );
        }
      } finally {
        setProfileLoading(false);
      }
    };

    const fetchScreenTime = async () => {
      try {
        setScreenTimeLoading(true);
        setScreenTimeError("");

        const response = await api.get("/screen-time", {
          params: {
            usage_date: getToday(),
          },
        });

        setScreenTime(response.data);
      } catch (error) {
        setScreenTimeError(
          error.response?.data?.detail ||
            "Could not load screen time."
        );
      } finally {
        setScreenTimeLoading(false);
      }
    };

    const fetchHabits = async () => {
      try {
        setHabitsLoading(true);
        setHabitsError("");

        const response = await api.get("/habits");
        const activeHabits = response.data.filter(
          (habit) => habit.is_active
        );

        setHabits(activeHabits);

        const streakResults = await Promise.all(
          activeHabits.map(async (habit) => {
            try {
              const streakResponse = await api.get(
                `/habits/${habit.id}/streak`
              );

              return {
                id: habit.id,
                streak: streakResponse.data.current_streak,
                lastCompletedDate:
                  streakResponse.data.last_completed_date,
              };
            } catch {
              return {
                id: habit.id,
                streak: 0,
                lastCompletedDate: null,
              };
            }
          })
        );

        const streakMap = {};

        streakResults.forEach((item) => {
          streakMap[item.id] = {
            streak: item.streak,
            lastCompletedDate: item.lastCompletedDate,
          };
        });

        setHabitStreaks(streakMap);
      } catch (error) {
        setHabitsError(
          error.response?.data?.detail ||
            "Could not load your habits."
        );
      } finally {
        setHabitsLoading(false);
      }
    };

    fetchProfile();
    fetchScreenTime();
    fetchHabits();
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const formatFreeTime = (minutes) => {
    if (minutes < 60) {
      return `${minutes} minutes`;
    }

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    return remainingMinutes
      ? `${hours}h ${remainingMinutes}m`
      : `${hours} hours`;
  };

  const totalScreenMinutes = screenTime.reduce(
    (total, entry) => total + entry.duration_minutes,
    0
  );

  const formatScreenTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    return `${hours}h ${String(remainingMinutes).padStart(2, "0")}m`;
  };

  const today = getToday();

  const completedHabits = habits.filter(
    (habit) =>
      habitStreaks[habit.id]?.lastCompletedDate === today
  );

  const completedCount = completedHabits.length;

  const dailyProgress = habits.length
    ? Math.round((completedCount / habits.length) * 100)
    : 0;

  const bestStreak = habits.reduce(
    (best, habit) =>
      Math.max(
        best,
        habitStreaks[habit.id]?.streak || 0
      ),
    0
  );

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="brand">✦ HABITVERSE</div>

        <nav>
          <a
            className="nav-link active"
            href="/dashboard"
            onClick={(e) => {
              e.preventDefault();
              navigate("/dashboard");
            }}
          >
            ▦ Dashboard
          </a>

          <a
            className="nav-link"
            href="/screen-time"
            onClick={(e) => {
              e.preventDefault();
              navigate("/screen-time");
            }}
          >
            ◷ Screen Time
          </a>

          <a
            className="nav-link"
            href="/habits"
            onClick={(e) => {
              e.preventDefault();
              navigate("/habits");
            }}
          >
            ◎ My Habits
          </a>

          <a className="nav-link" href="/recommendations" onClick={(e) => { e.preventDefault(); navigate("/recommendations"); }}>✧ Recommendations</a>

          <a
            className="nav-link"
            href="/onboarding"
            onClick={(e) => {
              e.preventDefault();
              navigate("/onboarding");
            }}
          >
            ◉ My Profile
          </a>
        </nav>

        <button className="logout-button" onClick={handleLogout}>
          <LogOut size={18} /> Sign out
        </button>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">YOUR PERSONAL WELLNESS SPACE</p>
            <h1>Dashboard</h1>
          </div>

          <div className="user-avatar">
            {user?.email?.[0]?.toUpperCase() || "U"}
          </div>
        </header>

        <section className="welcome-section">
          <div>
            <p className="eyebrow">WELCOME TO YOUR JOURNEY</p>
            <h2>Build a life beyond the scroll.</h2>
            <p>Small steps today. A better you tomorrow.</p>
          </div>

          <Sparkles size={55} />
        </section>

        <section className="stats-grid">
          <div
            className="stat-card"
            onClick={() => navigate("/screen-time")}
            style={{ cursor: "pointer" }}
          >
            <Clock />
            <p>Daily Screen Time</p>

            <h2>
              {screenTimeLoading
                ? "Loading..."
                : screenTimeError
                  ? "--"
                  : formatScreenTime(totalScreenMinutes)}
            </h2>

            <span>
              {screenTimeError
                ? "Unable to load usage"
                : screenTimeLoading
                  ? "Loading your usage..."
                  : `${screenTime.length} recorded activities today`}
            </span>
          </div>

          <div
            className="stat-card"
            onClick={() => navigate("/habits")}
            style={{ cursor: "pointer" }}
          >
            <Target />
            <p>Active Habits</p>

            <h2>
              {habitsLoading ? "..." : habitsError ? "--" : habits.length}
            </h2>

            <span>
              {habitsLoading
                ? "Loading habits..."
                : habitsError
                  ? "Unable to load habits"
                  : "Your active routines"}
            </span>
          </div>

          <div
            className="stat-card"
            onClick={() => navigate("/habits")}
            style={{ cursor: "pointer" }}
          >
            <Flame />
            <p>Current Streak</p>

            <h2>
              {habitsLoading
                ? "..."
                : habitsError
                  ? "--"
                  : `${bestStreak} days`}
            </h2>

            <span>Keep your momentum going</span>
          </div>

          <div
            className="stat-card"
            onClick={() => navigate("/habits")}
            style={{ cursor: "pointer" }}
          >
            <TrendingUp />
            <p>Today's Progress</p>

            <h2>
              {habitsLoading
                ? "..."
                : habitsError
                  ? "--"
                  : `${dailyProgress}%`}
            </h2>

            <span>
              {habitsLoading
                ? "Loading progress..."
                : `${completedCount} of ${habits.length} completed`}
            </span>
          </div>
        </section>

        <section className="dashboard-bottom">
          <div className="content-card">
            <div className="profile-summary-header">
              <div>
                <h3>Today's Habits</h3>
                <p className="muted">
                  Your daily wellness progress.
                </p>
              </div>

              <button
                className="primary-button"
                onClick={() => navigate("/habits")}
              >
                View all →
              </button>
            </div>

            {habitsLoading ? (
              <p className="muted">Loading habits...</p>
            ) : habitsError ? (
              <p className="muted">{habitsError}</p>
            ) : habits.length === 0 ? (
              <div>
                <p className="muted">
                  You haven't created any habits yet.
                </p>

                <button
                  className="primary-button"
                  onClick={() => navigate("/habits")}
                >
                  <Target size={16} /> Create your first habit
                </button>
              </div>
            ) : (
              habits.slice(0, 4).map((habit) => {
                const isCompleted =
                  habitStreaks[habit.id]?.lastCompletedDate === today;

                return (
                  <div
                    className="recommendation"
                    key={habit.id}
                  >
                    <div>
                      <strong>{habit.name}</strong>
                      <p>
                        {habit.description ||
                          (habit.frequency === "daily"
                            ? "Daily habit"
                            : "Weekly habit")}
                      </p>
                    </div>

                    <span
                      className="habit-status"
                      style={{
                        marginLeft: "auto",
                        color: isCompleted ? "#2BD7D1" : "#8CA6C5",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {isCompleted ? (
                        <>
                          <Check size={15} /> Done
                        </>
                      ) : (
                        "Not done"
                      )}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          <div className="content-card">
            <h3>Recommended for you</h3>

            <p className="muted">
              Discover activities that help you spend less time scrolling.
            </p>

            <div className="recommendation">
              <Sparkles />

              <div>
                <strong>Take a mindful break</strong>
                <p>Try 10 minutes away from your screen.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="content-card profile-summary">
          <div className="profile-summary-header">
            <div>
              <p className="eyebrow">YOUR PERSONAL INFORMATION</p>
              <h3>My Wellness Profile</h3>
            </div>

            <button
              className="primary-button"
              onClick={() => navigate("/onboarding")}
            >
              <Pencil size={15} />
              Edit profile
            </button>
          </div>

          {profileLoading ? (
            <p className="muted">Loading your profile...</p>
          ) : profileError ? (
            <div>
              <p className="muted">{profileError}</p>

              <button
                className="primary-button"
                onClick={() => navigate("/onboarding")}
              >
                Complete your profile →
              </button>
            </div>
          ) : profile ? (
            <div className="profile-details">
              <div className="profile-detail-item">
                <UserRound size={20} />

                <div>
                  <span>Age group</span>
                  <strong>
                    {ageGroupLabels[profile.age_group] ||
                      profile.age_group}
                  </strong>
                </div>
              </div>

              <div className="profile-detail-item">
                <CalendarClock size={20} />

                <div>
                  <span>Daily free time</span>
                  <strong>
                    {formatFreeTime(profile.daily_free_time)}
                  </strong>
                </div>
              </div>

              <div className="profile-detail-item">
                <Heart size={20} />

                <div>
                  <span>Your interests</span>

                  <div className="profile-tags">
                    {profile.interests?.length
                      ? profile.interests.map((item) => (
                          <span className="profile-tag" key={item}>
                            {item}
                          </span>
                        ))
                      : "Not specified"}
                  </div>
                </div>
              </div>

              <div className="profile-detail-item">
                <Target size={20} />

                <div>
                  <span>Your goals</span>

                  <div className="profile-tags">
                    {profile.goals?.length
                      ? profile.goals.map((item) => (
                          <span className="profile-tag" key={item}>
                            {item}
                          </span>
                        ))
                      : "Not specified"}
                  </div>
                </div>
              </div>

              <div className="profile-detail-item">
                <Sparkles size={20} />

                <div>
                  <span>Habits to improve</span>

                  <div className="profile-tags">
                    {profile.habits_to_improve?.length
                      ? profile.habits_to_improve.map((item) => (
                          <span className="profile-tag" key={item}>
                            {item}
                          </span>
                        ))
                      : "Not specified"}
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        <footer>
          HABITVERSE © 2026 · Your life, your balance.
        </footer>
      </main>
    </div>
  );
}
