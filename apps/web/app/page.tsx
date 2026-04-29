"use client";
import React, { useEffect, useRef, useState } from "react";
import { useSocket } from "../context/socketProvider";

const Page = () => {
  // socketId is our own ID — we compare msg.senderId === socketId to decide
  // which side to render the bubble: RIGHT for me, LEFT for others.
  const { sendMessage, receivedMessages, socketId } = useSocket();
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null); // used to auto-scroll to the latest message

  // Auto-scroll to the bottom every time a new message arrives
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [receivedMessages]);

  const handleSend = () => {
    if (input.trim() === "") return;
    sendMessage(input);
    setInput("");
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleSend();
  };

  // Format ISO timestamp to a readable HH:MM format for message display
  const formatTime = (timestamp: string) =>
    new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={{ margin: 0 }}>💬 Chat Room</h2>
        <span style={styles.onlineIndicator}>● Online</span>
      </div>

      {/* Messages Section */}
      <div style={styles.messagesContainer}>
        {receivedMessages.length === 0 ? (
          <p style={styles.emptyText}>No messages yet. Start chatting!</p>
        ) : (
          receivedMessages.map((msg, index) => {
            // KEY logic: if the senderId matches our own socketId → show on RIGHT (my message)
            // otherwise → show on LEFT (someone else's message)
            const isMe = msg.senderId === socketId;

            return (
              <div
                key={index}
                style={{
                  ...styles.messageWrapper,
                  justifyContent: isMe ? "flex-end" : "flex-start",
                }}
              >
                {/* Avatar shown on LEFT for other users */}
                {!isMe && (
                  <div style={styles.avatar}>
                    {msg.senderId.slice(0, 2).toUpperCase()}
                  </div>
                )}

                <div style={{ maxWidth: "70%" }}>
                  {/* Sender label — shows shortened socket ID for others, "You" for self */}
                  <span
                    style={{
                      ...styles.senderLabel,
                      textAlign: isMe ? "right" : "left",
                      display: "block",
                    }}
                  >
                    {isMe ? "You" : `${msg.senderId.slice(0, 8)}...`}
                  </span>

                  {/* Message bubble — blue on right for me, purple on left for others */}
                  <div
                    style={{
                      ...styles.messageBubble,
                      ...(isMe ? styles.myMessage : styles.otherMessage),
                    }}
                  >
                    <p style={{ margin: 0 }}>{msg.message}</p>
                  </div>

                  {/* Timestamp below the bubble */}
                  <span
                    style={{
                      ...styles.timestamp,
                      textAlign: isMe ? "right" : "left",
                      display: "block",
                    }}
                  >
                    {formatTime(msg.timestamp)}
                  </span>
                </div>

                {/* Avatar shown on RIGHT for self */}
                {isMe && (
                  <div style={{ ...styles.avatar, backgroundColor: "#e94560" }}>Me</div>
                )}
              </div>
            );
          })
        )}
        {/* Invisible anchor div — scrollIntoView targets this to keep view at latest message */}
        <div ref={bottomRef} />
      </div>

      {/* Input Section */}
      <div style={styles.inputContainer}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyPress}
          placeholder="Type a message..."
          style={styles.input}
        />
        <button onClick={handleSend} style={styles.sendButton}>
          ➤
        </button>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    display: "flex",
    flexDirection: "column",
    height: "100vh",
    maxWidth: "650px",
    margin: "0 auto",
    fontFamily: "Arial, sans-serif",
    backgroundColor: "#1a1a2e",
    color: "#fff",
  },
  header: {
    padding: "16px 20px",
    backgroundColor: "#16213e",
    textAlign: "center",
    borderBottom: "1px solid #0f3460",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "12px",
  },
  onlineIndicator: {
    color: "#4caf50",
    fontSize: "12px",
  },
  messagesContainer: {
    flex: 1,
    overflowY: "auto",
    padding: "16px",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  emptyText: {
    textAlign: "center",
    color: "#888",
    marginTop: "40px",
  },
  // Wrapper row for each message — justifyContent flips direction (left vs right)
  messageWrapper: {
    display: "flex",
    alignItems: "flex-end",
    gap: "8px",
  },
  // Circular avatar showing initials (others) or "Me" (self)
  avatar: {
    width: "32px",
    height: "32px",
    borderRadius: "50%",
    backgroundColor: "#533483",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "11px",
    fontWeight: "bold",
    flexShrink: 0,
    color: "#fff",
  },
  messageBubble: {
    padding: "10px 14px",
    borderRadius: "18px",
    wordWrap: "break-word",
    fontSize: "14px",
    lineHeight: "1.4",
  },
  // MY messages — blue bubble on the RIGHT
  myMessage: {
    backgroundColor: "#0f3460",
    borderBottomRightRadius: "4px",
    color: "#fff",
  },
  // OTHERS' messages — purple bubble on the LEFT
  otherMessage: {
    backgroundColor: "#533483",
    borderBottomLeftRadius: "4px",
    color: "#fff",
  },
  senderLabel: {
    fontSize: "11px",
    color: "#aaa",
    marginBottom: "2px",
  },
  // Small timestamp shown below each bubble
  timestamp: {
    fontSize: "10px",
    color: "#666",
    marginTop: "2px",
  },
  inputContainer: {
    display: "flex",
    padding: "12px",
    gap: "8px",
    backgroundColor: "#16213e",
    borderTop: "1px solid #0f3460",
  },
  input: {
    flex: 1,
    padding: "12px",
    borderRadius: "24px",
    border: "1px solid #0f3460",
    backgroundColor: "#1a1a2e",
    color: "#fff",
    fontSize: "14px",
    outline: "none",
  },
  sendButton: {
    padding: "12px 18px",
    borderRadius: "50%",
    border: "none",
    backgroundColor: "#e94560",
    color: "#fff",
    fontSize: "16px",
    cursor: "pointer",
    fontWeight: "bold",
  },
};

export default Page;