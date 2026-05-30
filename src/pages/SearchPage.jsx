import React, { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { collection, getDocs, query } from "firebase/firestore";
import { db } from "../firebase/config";
import Avatar from "../components/common/Avatar";
import LoadingSpinner from "../components/common/LoadingSpinner";

export default function SearchPage() {
  const [params] = useSearchParams();
  const q = params.get("q") || "";
  const [results, setResults] = useState({ users: [], jobs: [] });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("people");

  useEffect(() => {
    if (!q) return;
    async function search() {
      setLoading(true);
      const term = q.toLowerCase();
      const [usersSnap, jobsSnap] = await Promise.all([
        getDocs(query(collection(db, "users"))),
        getDocs(query(collection(db, "jobs"))),
      ]);
      setResults({
        users: usersSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter(
            (u) =>
              u.displayName?.toLowerCase().includes(term) ||
              u.headline?.toLowerCase().includes(term) ||
              u.skills?.some((s) => s.toLowerCase().includes(term)),
          ),
        jobs: jobsSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter(
            (j) =>
              j.title?.toLowerCase().includes(term) ||
              j.company?.toLowerCase().includes(term) ||
              j.description?.toLowerCase().includes(term),
          ),
      });
      setLoading(false);
    }
    search();
  }, [q]);

  return (
    <div className="page-inner">
      <h1 className="search-page__title">
        Results for "<span className="search-page__query">{q}</span>"
      </h1>
      <p className="search-page__count">
        {results.users.length + results.jobs.length} results found
      </p>
      <div className="search-tabs">
        {[
          ["people", `People (${results.users.length})`],
          ["jobs", `Jobs (${results.jobs.length})`],
        ].map(([t, l]) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`btn btn-sm ${tab === t ? "btn-primary" : "btn-ghost"}`}
          >
            {l}
          </button>
        ))}
      </div>
      {loading ? (
        <div className="spinner-wrap">
          <LoadingSpinner />
        </div>
      ) : tab === "people" ? (
        <div className="search-results">
          {results.users.map((u) => (
            <Link
              key={u.id}
              to={`/profile/${u.id}`}
              className="card search-user-card"
            >
              <Avatar user={u} size="md" />
              <div>
                <div className="search-user-name">{u.displayName}</div>
                {u.headline && (
                  <div className="search-user-headline">{u.headline}</div>
                )}
                {u.skills?.length > 0 && (
                  <div className="search-user-skills">
                    {u.skills.slice(0, 4).map((s) => (
                      <span
                        key={s}
                        className="badge badge-accent"
                        className="badge-xs2"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </Link>
          ))}
          {results.users.length === 0 && (
            <p className="no-results">No people found</p>
          )}
        </div>
      ) : (
        <div className="search-results">
          {results.jobs.map((j) => (
            <Link key={j.id} to="/jobs" className="card search-job-link">
              <div className="search-job-title">{j.title}</div>
              <div className="search-job-company">{j.company}</div>
              {j.location && (
                <div className="search-job-location">📍 {j.location}</div>
              )}
            </Link>
          ))}
          {results.jobs.length === 0 && (
            <p className="no-results">No jobs found</p>
          )}
        </div>
      )}
    </div>
  );
}
