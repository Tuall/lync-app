import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import {
  getJobs,
  createJob,
  applyToJob,
  getUserApplications,
} from "../firebase/services";
import LoadingSpinner from "../components/common/LoadingSpinner";
import { formatDistanceToNow } from "date-fns";
import toast from "react-hot-toast";

const TYPES = ["Full-time", "Part-time", "Contract", "Internship", "Remote"];

export default function JobsPage() {
  const { currentUser, userProfile } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [showPost, setShowPost] = useState(false);
  const [applications, setApplications] = useState([]);
  const [filter, setFilter] = useState("");
  const [applyModal, setApplyModal] = useState(null);

  useEffect(() => {
    const unsub = getJobs((snap) => {
      setJobs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    getUserApplications(currentUser.uid).then(setApplications);
  }, [currentUser]);

  const appliedIds = applications.map((a) => a.jobId);
  const filtered = jobs.filter(
    (j) =>
      !filter ||
      j.type === filter ||
      j.title?.toLowerCase().includes(filter.toLowerCase()) ||
      j.company?.toLowerCase().includes(filter.toLowerCase()),
  );

  return (
    <div className="page-inner">
      <div className="jobs-page__header">
        <h1 className="jobs-page__title">Job Board</h1>
        <button className="btn btn-primary" onClick={() => setShowPost(true)}>
          + Post a Job
        </button>
      </div>

      <div className="jobs-filters">
        <input
          className="input jobs-filters__search"
          placeholder="Search jobs, companies..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <div className="jobs-type-filters">
          {TYPES.map((t) => (
            <button
              key={t}
              className={`btn btn-sm ${filter === t ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setFilter((f) => (f === t ? "" : t))}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="spinner-wrap-full">
          <LoadingSpinner size="md" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">◈</div>
          <p>No jobs found. Be the first to post!</p>
        </div>
      ) : (
        <div className="jobs-grid">
          {filtered.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              selected={selected?.id === job.id}
              applied={appliedIds.includes(job.id)}
              onClick={() => setSelected(job)}
              onApply={() => setApplyModal(job)}
            />
          ))}
        </div>
      )}

      {showPost && (
        <PostJobModal
          onClose={() => setShowPost(false)}
          userId={currentUser.uid}
        />
      )}
      {applyModal && (
        <ApplyModal
          job={applyModal}
          userId={currentUser.uid}
          userProfile={userProfile}
          onClose={() => setApplyModal(null)}
          onApplied={() => {
            getUserApplications(currentUser.uid).then(setApplications);
            setApplyModal(null);
          }}
        />
      )}
    </div>
  );
}

function JobCard({ job, selected, applied, onClick, onApply }) {
  const time = job.createdAt?.toDate
    ? formatDistanceToNow(job.createdAt.toDate(), { addSuffix: true })
    : "Recently";
  return (
    <div
      onClick={onClick}
      className={`card job-card${selected ? " selected" : ""}`}
    >
      <div className="job-card__header">
        <div>
          <h3 className="job-card__title">{job.title}</h3>
          <p className="job-card__company">{job.company}</p>
        </div>
        {job.type && <span className="badge badge-accent">{job.type}</span>}
      </div>
      {job.location && <p className="job-card__location">📍 {job.location}</p>}
      {job.salary && <p className="job-card__salary">💰 {job.salary}</p>}
      <p className="job-card__desc">{job.description}</p>
      <div className="job-card__footer">
        <span className="job-card__meta">
          {time} · {job.applicantCount || 0} applicants
        </span>
        <button
          className={`btn btn-sm ${applied ? "btn-secondary" : "btn-primary"}`}
          onClick={(e) => {
            e.stopPropagation();
            if (!applied) onApply();
          }}
          disabled={applied}
        >
          {applied ? "Applied ✓" : "Apply Now"}
        </button>
      </div>
    </div>
  );
}

function PostJobModal({ onClose, userId }) {
  const [form, setForm] = useState({
    title: "",
    company: "",
    location: "",
    type: "Full-time",
    salary: "",
    description: "",
    requirements: "",
  });
  const [loading, setLoading] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.title || !form.company || !form.description) {
      toast.error("Fill required fields");
      return;
    }
    setLoading(true);
    try {
      await createJob(userId, form);
      toast.success("Job posted!");
      onClose();
    } catch {
      toast.error("Failed to post job");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">Post a Job</h2>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="job-form">
          {[
            ["title", "Job Title *"],
            ["company", "Company *"],
            ["location", "Location"],
            ["salary", "Salary Range"],
          ].map(([k, label]) => (
            <div key={k} className="input-group">
              <label className="input-label">{label}</label>
              <input
                className="input"
                value={form[k]}
                onChange={(e) => set(k, e.target.value)}
              />
            </div>
          ))}
          <div className="input-group">
            <label className="input-label">Type</label>
            <select
              className="input"
              value={form.type}
              onChange={(e) => set("type", e.target.value)}
            >
              {TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="input-group">
            <label className="input-label">Description *</label>
            <textarea
              className="input textarea-tall"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </div>
          <div className="input-group">
            <label className="input-label">Requirements</label>
            <textarea
              className="input textarea-tall"
              value={form.requirements}
              onChange={(e) => set("requirements", e.target.value)}
            />
          </div>
          <button
            className="btn btn-primary btn-full"
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? "Posting..." : "Post Job"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ApplyModal({ job, userId, userProfile, onClose, onApplied }) {
  const [coverLetter, setCoverLetter] = useState("");
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleApply = async () => {
    setLoading(true);
    try {
      // resume is a URL string (Google Drive link, etc.)
      const resumeUrl = typeof resume === "string" ? resume.trim() : "";
      await applyToJob(job.id, userId, job.postedBy, resumeUrl, coverLetter);
      toast.success("Application submitted!");
      onApplied();
    } catch (err) {
      toast.error(
        err.message === "Already applied"
          ? "Already applied!"
          : "Application failed",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">Apply: {job.title}</h2>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        <p className="apply-company">{job.company}</p>
        <div className="apply-form">
          <div className="apply-as-box">
            Applying as <strong>{userProfile?.displayName}</strong>
          </div>
          <div className="input-group">
            <label className="input-label">Cover Letter</label>
            <textarea
              className="input textarea-xl"
              placeholder="Tell them why you're a great fit..."
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
            />
          </div>
          <div className="input-group">
            <label className="input-label">
              Resume URL{" "}
              <span style={{ color: "var(--text3)", fontWeight: 400 }}>
                (optional)
              </span>
            </label>
            <input
              className="input"
              placeholder="Paste a link to your resume (Google Drive, Dropbox, etc.)"
              value={resume || ""}
              onChange={(e) => setResume(e.target.value)}
            />
            <p style={{ fontSize: 12, color: "var(--text3)", marginTop: 4 }}>
              Tip: Upload your CV to Google Drive, set it to "Anyone with link
              can view", then paste the link here.
            </p>
          </div>
          <div className="apply-form__actions">
            <button
              className="btn btn-primary apply-submit"
              onClick={handleApply}
              disabled={loading}
            >
              {loading ? "Submitting..." : "Submit Application"}
            </button>
            <button className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
