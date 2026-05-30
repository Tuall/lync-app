import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../../contexts/AuthContext";
import {
  sendMessage,
  getMessages,
  getConversationId,
  markMessagesRead,
} from "../../firebase/services";
import Avatar from "../common/Avatar";
import { formatDistanceToNow } from "date-fns";
import toast from "react-hot-toast";

export default function ChatWindow({ otherUser }) {
  const { currentUser } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const conversationId = getConversationId(currentUser.uid, otherUser.id);

  useEffect(() => {
    const unsub = getMessages(conversationId, (snap) => {
      setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      markMessagesRead(conversationId, currentUser.uid);
    });
    return unsub;
  }, [conversationId, currentUser.uid]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text) return;
    setInput("");
    setSending(true);
    try {
      await sendMessage(currentUser.uid, otherUser.id, text);
    } catch {
      toast.error("Failed to send");
      setInput(text);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="chat-window">
      <div className="chat-window__header">
        <Avatar user={otherUser} size="sm" />
        <div>
          <div className="chat-window__name">{otherUser.displayName}</div>
          <div className="chat-window__role">
            {otherUser.headline || "Member"}
          </div>
        </div>
      </div>

      <div className="chat-window__messages">
        {messages.length === 0 && (
          <p className="chat-window__start-msg">
            Start the conversation with {otherUser.displayName}
          </p>
        )}
        {messages.map((msg) => {
          const isMe = msg.senderId === currentUser.uid;
          const time = msg.createdAt?.toDate
            ? formatDistanceToNow(msg.createdAt.toDate(), { addSuffix: true })
            : "Just now";
          return (
            <div
              key={msg.id}
              className={`chat-msg${isMe ? " mine" : " theirs"}`}
            >
              {!isMe && <Avatar user={otherUser} size="sm" />}
              <div>
                <div className="chat-msg__bubble">{msg.text}</div>
                <div className="chat-msg__time">{time}</div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="chat-window__input-row">
        <input
          className="input chat-window__input"
          placeholder="Type a message..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !sending) {
              e.preventDefault();
              handleSend();
            }
          }}
        />
        <button
          className="btn btn-primary"
          onClick={handleSend}
          disabled={sending || !input.trim()}
        >
          {sending ? "..." : "Send"}
        </button>
      </div>
    </div>
  );
}
