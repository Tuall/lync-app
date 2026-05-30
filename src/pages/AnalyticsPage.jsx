import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { getAnalytics } from "../firebase/services";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import LoadingSpinner from "../components/common/LoadingSpinner";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../firebase/config";

export default function AnalyticsPage() {
  const { currentUser, userProfile } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [postStats, setPostStats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const data = await getAnalytics(currentUser.uid);
      setAnalytics(data);
      const snap = await getDocs(
        query(
          collection(db, "posts"),
          where("authorId", "==", currentUser.uid),
        ),
      );
      const posts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const days = {};
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toLocaleDateString("en", { weekday: "short" });
        days[key] = { day: key, posts: 0, likes: 0, comments: 0 };
      }
      posts.forEach((p) => {
        if (!p.createdAt?.toDate) return;
        const key = p.createdAt
          .toDate()
          .toLocaleDateString("en", { weekday: "short" });
        if (days[key]) {
          days[key].posts++;
          days[key].likes += p.likeCount || 0;
          days[key].comments += p.commentCount || 0;
        }
      });
      setPostStats(Object.values(days));
      setLoading(false);
    }
    load();
  }, [currentUser]);

  const STATS = [
    {
      label: "Profile Views",
      value: analytics?.profileViews || 0,
      icon: "👁",
      color: "var(--accent2)",
      desc: "Total profile views",
    },
    {
      label: "Connections",
      value: userProfile?.connections?.length || 0,
      icon: "◎",
      color: "var(--green)",
      desc: "Active connections",
    },
    {
      label: "Post Reach",
      value: analytics?.postReach || 0,
      icon: "📡",
      color: "var(--amber)",
      desc: "Total posts created",
    },
    {
      label: "Followers",
      value: userProfile?.followers?.length || 0,
      icon: "⬡",
      color: "var(--accent)",
      desc: "People following you",
    },
  ];

  const tooltipStyle = {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    color: "var(--text)",
  };
  const tickStyle = { fill: "var(--text3)", fontSize: 12 };

  if (loading)
    return (
      <div className="spinner-wrap-full">
        <LoadingSpinner size="lg" center />
      </div>
    );

  return (
    <div className="page-inner">
      <h1 className="analytics-page__title">Analytics</h1>
      <p className="analytics-page__sub">
        How your profile and content are performing
      </p>

      <div className="analytics-stats">
        {STATS.map((s) => (
          <div key={s.label} className="card analytics-stat">
            <div className="analytics-stat__icon">{s.icon}</div>
            <div className="analytics-stat__value" style={{ color: s.color }}>
              {s.value.toLocaleString()}
            </div>
            <div className="analytics-stat__label">{s.label}</div>
            <div className="analytics-stat__desc">{s.desc}</div>
          </div>
        ))}
      </div>

      <div className="analytics-charts">
        <div className="card">
          <h3 className="analytics-chart__title">
            Post Activity (Last 7 Days)
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={postStats}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="day"
                tick={tickStyle}
                axisLine={false}
                tickLine={false}
              />
              <YAxis tick={tickStyle} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar
                dataKey="posts"
                fill="var(--accent)"
                radius={[4, 4, 0, 0]}
                name="Posts"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h3 className="analytics-chart__title">Engagement (Last 7 Days)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={postStats}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="day"
                tick={tickStyle}
                axisLine={false}
                tickLine={false}
              />
              <YAxis tick={tickStyle} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line
                type="monotone"
                dataKey="likes"
                stroke="var(--accent2)"
                strokeWidth={2}
                dot={false}
                name="Likes"
              />
              <Line
                type="monotone"
                dataKey="comments"
                stroke="var(--green)"
                strokeWidth={2}
                dot={false}
                name="Comments"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
