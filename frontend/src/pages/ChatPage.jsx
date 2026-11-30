import { useState } from "react"
import { useChat } from "../hooks/useChat"
import { getStats } from "../services/api"
import Header from "../components/Header"
import ChatBubble from "../components/ChatBubble"
import ChatInput from "../components/ChatInput"
import TypingDots from "../components/TypingDots"

const SUGGESTIONS = [
    "How do I get my transcript?",
    "How do I apply for financial aid?",
    "How do I apply for campus housing?",
    "Where is the career center?",
    "What are the library hours?",
    "I need mental health support",
]

export default function ChatPage({ onSignOut }) {
    const {
        messages, input, typing, ragEnabled,
        charCount, bottomRef,
        doSend, handleInput, handleKey,
    } = useChat({ onSessionExpired: onSignOut })

    const [stats, setStats] = useState(null)

    async function openStats() {
        try {
            const data = await getStats()
            setStats(data.top_topics || [])
        } catch {
            setStats([])
        }
    }

    return (
        <div style={{
            display: "flex",
            flexDirection: "column",
            height: "100dvh",
            maxWidth: 860,
            margin: "0 auto",
            width: "100%",
        }}>
            <Header ragEnabled={ragEnabled} onStats={openStats} onSignOut={onSignOut} />

            <div style={{
                flex: 1,
                overflowY: "auto",
                padding: "24px 20px",
                display: "flex",
                flexDirection: "column",
                gap: 16,
            }}>
                {messages.length <= 1 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
                        {SUGGESTIONS.map(question => (
                            <button
                                key={question}
                                onClick={() => doSend(question)}
                                style={{
                                    padding: "8px 16px",
                                    background: "var(--surface2)",
                                    border: "1px solid var(--border)",
                                    borderRadius: 20,
                                    fontSize: 13,
                                    color: "var(--muted)",
                                    fontFamily: "inherit",
                                    cursor: "pointer",
                                }}
                            >{question}</button>
                        ))}
                    </div>
                )}

                {messages.map((msg, i) => (
                    <ChatBubble key={i} message={msg} />
                ))}

                {typing && <TypingDots />}
                <div ref={bottomRef} />
            </div>

            <ChatInput
                input={input}
                onChange={handleInput}
                onSend={doSend}
                onKey={handleKey}
                charCount={charCount}
            />

            {stats && (
                <div
                    onClick={() => setStats(null)}
                    style={{
                        position: "fixed",
                        inset: 0,
                        background: "rgba(0,0,0,0.7)",
                        backdropFilter: "blur(4px)",
                        zIndex: 100,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                    }}
                >
                    <div
                        onClick={e => e.stopPropagation()}
                        style={{
                            background: "var(--surface)",
                            border: "1px solid var(--border)",
                            borderRadius: 16,
                            padding: 28,
                            width: 380,
                            maxWidth: "90vw",
                        }}
                    >
                        <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 20 }}>
                            Most asked topics
                        </div>

                        {stats.length === 0 ? (
                            <p style={{ color: "var(--muted)", fontSize: 13 }}>No questions recorded yet.</p>
                        ) : stats.map(topic => (
                            <div key={topic.intent} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                                <span style={{ fontSize: 12, color: "var(--muted)", width: 150, flexShrink: 0, textTransform: "capitalize" }}>
                                    {topic.intent}
                                </span>
                                <div style={{ flex: 1, background: "var(--bg)", borderRadius: 4, height: 6, overflow: "hidden" }}>
                                    <div style={{
                                        height: "100%",
                                        background: "#006633",
                                        borderRadius: 4,
                                        width: `${(topic.count / stats[0].count) * 100}%`,
                                    }} />
                                </div>
                                <span style={{ fontSize: 11, color: "var(--muted)", width: 24, textAlign: "right" }}>
                                    {topic.count}
                                </span>
                            </div>
                        ))}

                        <button
                            onClick={() => setStats(null)}
                            style={{
                                marginTop: 20,
                                width: "100%",
                                background: "var(--surface2)",
                                border: "1px solid var(--border)",
                                color: "var(--text)",
                                padding: 10,
                                borderRadius: 8,
                                fontSize: 13,
                                fontFamily: "inherit",
                                cursor: "pointer",
                            }}
                        >Close</button>
                    </div>
                </div>
            )}
        </div>
    )
}