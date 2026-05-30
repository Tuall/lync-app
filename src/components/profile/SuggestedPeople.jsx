import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { collection, getDocs, limit, query } from "firebase/firestore";
import { db } from "../../firebase/config";
import { useAuth } from "../../contexts/AuthContext";
import { sendConnectionRequest } from "../../firebase/services";
import Avatar from "../common/Avatar";
import toast from "react-hot-toast";

export default function SuggestedPeople() {
  const { currentUser, userProfile } = useAuth();
  const [people, setPeople] = useState([]);
  const [sent, setSent] = useState({});

  useEffect(() => {
    async function load() {
      const snap = await getDocs(query(collection(db, "users"), limit(10)));
      const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setPeople(
        all
          .filter(
            (u) =>
              u.id !== currentUser?.uid &&
              !userProfile?.connections?.includes(u.id) &&
              !userProfile?.connectionRequests?.includes(u.id),
          )
          .slice(0, 5),
      );
    }
    load();
  }, [currentUser, userProfile]);

  const connect = async (uid) => {
    try {
      await sendConnectionRequest(currentUser.uid, uid);
      setSent((s) => ({ ...s, [uid]: true }));
      toast.success("Request sent!");
    } catch {
      toast.error("Failed");
    }
  };

  if (people.length === 0) return null;

  return (
    <div className="card feed-layout__sidebar">
      <h4 className="suggested__title">People you may know</h4>
      <div className="suggested__list">
        {people.map((p) => (
          <div key={p.id} className="suggested__item">
            <Link to={`/profile/${p.id}`} className="suggested__link">
              <Avatar user={p} size="sm" />
              <div>
                <div className="suggested__name">{p.displayName}</div>
                {p.headline && (
                  <div className="suggested__headline">{p.headline}</div>
                )}
              </div>
            </Link>
            <button
              className="btn btn-secondary btn-sm suggested__btn"
              onClick={() => connect(p.id)}
              disabled={sent[p.id]}
            >
              {sent[p.id] ? "Sent" : "+ Connect"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
