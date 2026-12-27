
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

const interestOptions = [
  "Technology",
  "Programming",
  "Sports",
  "Music",
  "Reading",
  "Art & Design",
  "Travel",
  "Gaming",
  "Fitness",
  "Learning",
];

const goalOptions = [
  "Reduce screen time",
  "Improve productivity",
  "Build healthy habits",
  "Improve mental balance",
  "Learn new skills",
  "Stay physically active",
];

const habitOptions = [
  "Excessive scrolling",
  "Late sleeping",
  "Procrastination",
  "Lack of exercise",
  "Poor time management",
  "Too much social media",
];

export default function Onboarding() {
  const navigate = useNavigate();

  const [ageGroup, setAgeGroup] = useState("");
  const [interests, setInterests] = useState([]);
  const [goals, setGoals] = useState([]);
  const [freeTime, setFreeTime] = useState(60);
  const [habits, setHabits] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const toggleOption = (value, list, setter) => {
    setter(
      list.includes(value)
        ? list.filter((item) => item !== value)
        : [...list, value]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!ageGroup || interests.length === 0 || goals.length === 0) {
      setError("Please select your age group, interests and goals.");
      return;
    }

    setLoading(true);

    try {
      await api.put("/users/me/profile", {
        age_group: ageGroup,
        interests,
        goals,
        daily_free_time: Number(freeTime),
        habits_to_improve: habits,
      });

      navigate("/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Could not save your profile. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="onboarding-page">
      <form className="onboarding-card" onSubmit={handleSubmit}>
        <div className="brand">✦ HABITVERSE</div>

        <p className="eyebrow">LET'S GET TO KNOW YOU</p>
        <h1>Build your personal wellness journey.</h1>
        <p className="onboarding-description">
          Tell us about yourself so we can recommend better habits
          and meaningful activities for you.
        </p>

        {error && <div className="error-message">{error}</div>}

        <section className="onboarding-section">
          <h2>01. Your age group</h2>

          <select
            value={ageGroup}
            onChange={(e) => setAgeGroup(e.target.value)}
            required
          >
            <option value="">Select your age group</option>
            <option value="under_18">Under 18</option>
            <option value="18_24">18–24</option>
            <option value="25_34">25–34</option>
            <option value="35_44">35–44</option>
            <option value="45_plus">45+</option>
            <option value="prefer_not_to_say">Prefer not to say</option>
          </select>
        </section>

        <section className="onboarding-section">
          <h2>02. What are you interested in?</h2>
          <p>Select all that apply.</p>

          <div className="option-grid">
            {interestOptions.map((item) => (
              <label className="option-item" key={item}>
                <input
                  type="checkbox"
                  checked={interests.includes(item)}
                  onChange={() =>
                    toggleOption(item, interests, setInterests)
                  }
                />
                <span>{item}</span>
              </label>
            ))}
          </div>
        </section>

        <section className="onboarding-section">
          <h2>03. What are your main goals?</h2>
          <p>Select all that apply.</p>

          <div className="option-grid">
            {goalOptions.map((item) => (
              <label className="option-item" key={item}>
                <input
                  type="checkbox"
                  checked={goals.includes(item)}
                  onChange={() =>
                    toggleOption(item, goals, setGoals)
                  }
                />
                <span>{item}</span>
              </label>
            ))}
          </div>
        </section>

        <section className="onboarding-section">
          <h2>04. Your available free time</h2>
          <p>How much free time do you have each day?</p>

          <div className="free-time-value">
            {freeTime} minutes / day
          </div>

          <input
            className="time-slider"
            type="range"
            min="15"
            max="480"
            step="15"
            value={freeTime}
            onChange={(e) => setFreeTime(e.target.value)}
          />
        </section>

        <section className="onboarding-section">
          <h2>05. Habits you want to improve</h2>
          <p>Select the habits you want to work on.</p>

          <div className="option-grid">
            {habitOptions.map((item) => (
              <label className="option-item" key={item}>
                <input
                  type="checkbox"
                  checked={habits.includes(item)}
                  onChange={() =>
                    toggleOption(item, habits, setHabits)
                  }
                />
                <span>{item}</span>
              </label>
            ))}
          </div>
        </section>

        <button className="onboarding-submit" type="submit" disabled={loading}>
          {loading ? "Saving your profile..." : "Save my profile →"}
        </button>
      </form>
    </main>
  );
}
