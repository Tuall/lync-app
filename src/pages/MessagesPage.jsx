import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { getUserConversations, getUserProfile } from "../firebase/services";
import ChatWindow from "../components/messaging/ChatWindow";
import Avatar from "../components/common/Avatar";
import { formatDistanceToNow } from "date-fns";
import LoadingSpinner from "../components/common/LoadingSpinner";

export default function MessagesPage() {
  const { currentUser, userProfile } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [otherUsers, setOtherUsers] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = getUserConversations(currentUser.uid, async (snap) => {
      const convs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setConversations(convs);
      const ids = [
        ...new Set(
          convs
            .map((c) => c.participants?.find((p) => p !== currentUser.uid))
            .filter(Boolean),
        ),
      ];
      const profiles = await Promise.all(ids.map((id) => getUserProfile(id)));
      const map = {};
      ids.forEach((id, i) => {
        map[id] = profiles[i];
      });
      setOtherUsers(map);
      setLoading(false);
    });
    return unsub;
  }, [currentUser]);

  const connectionIds = userProfile?.connections || [];

  return (
    <div className="page-inner messages-page">
      <h1>Messages</h1>
      <div className="two-col">
        {/* Sidebar */}
        <div className="card conv-list">
          <div className="conv-list__head">
            <h3 className="conv-list__title">Conversations</h3>
          </div>
          <div className="conv-list__scroll">
            {loading ? (
              <div className="spinner-wrap">
                <LoadingSpinner />
              </div>
            ) : conversations.length === 0 ? (
              <p className="conv-empty">No conversations yet.</p>
            ) : (
              conversations.map((conv) => {
                const otherId = conv.participants?.find(
                  (p) => p !== currentUser.uid,
                );
                const other = otherUsers[otherId];
                const unread = conv[`unread_${currentUser.uid}`] || 0;
                const active = selected?.id === conv.id;
                return (
                  <div
                    key={conv.id}
                    className={`conv-item${active ? " active" : ""}`}
                    onClick={() => setSelected({ ...conv, otherId })}
                  >
                    <Avatar user={other} size="sm" />
                    <div className="conv-item__info">
                      <div
                        className={`conv-item__name${unread > 0 ? " unread" : ""}`}
                      >
                        {other?.displayName || "..."}
                      </div>
                      <div className="conv-item__preview">
                        {conv.lastMessage || ""}
                      </div>
                    </div>
                    <div className="conv-item__right">
                      {conv.lastMessageTime?.toDate && (
                        <span className="conv-item__time">
                          {formatDistanceToNow(conv.lastMessageTime.toDate())}
                        </span>
                      )}
                      {unread > 0 && (
                        <span className="conv-item__unread-badge">
                          {unread}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {connectionIds.length > 0 && (
              <div className="conv-starters">
                <p className="conv-starters__label">Start a conversation</p>
                <ConnStarterList
                  connectionIds={connectionIds}
                  onSelect={(user) => {
                    setSelected({
                      id: null,
                      participants: [currentUser.uid, user.id],
                      otherId: user.id,
                    });
                    setOtherUsers((m) => ({ ...m, [user.id]: user }));
                  }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Chat area */}
        <div className="card chat-card">
          {selected ? (
            <ChatWindow
              otherUser={
                otherUsers[selected.otherId] || {
                  id: selected.otherId,
                  displayName: "...",
                }
              }
            />
          ) : (
            <div className="chat-empty">
              <div className="chat-empty__icon">◻</div>
              <p className="chat-empty__text">
                Select a conversation to start chatting
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ConnStarterList({ connectionIds, onSelect }) {
  const [users, setUsers] = useState([]);
  useEffect(() => {
    Promise.all(connectionIds.slice(0, 5).map((id) => getUserProfile(id))).then(
      (p) => setUsers(p.filter(Boolean)),
    );
  }, [connectionIds]);
  return (
    <div className="conv-starters__list">
      {users.map((u) => (
        <div key={u.id} className="conv-starter" onClick={() => onSelect(u)}>
          <Avatar user={u} size="sm" />
          <span className="conv-starter__name">{u.displayName}</span>
        </div>
      ))}
    </div>
  );
}
