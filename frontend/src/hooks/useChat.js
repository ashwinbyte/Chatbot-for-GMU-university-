import { useState, useRef, useCallback, useEffect } from "react"
import { sendMessage, checkHealth, SessionExpiredError } from "../services/api"

const GREETING =
    "Hi there. I'm the GMU Resource Assistant. Ask me anything about campus resources " +
    "like financial aid, housing, health services, careers, transcripts, and more."

function timeNow() {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
}

export function useChat({ onSessionExpired } = {}) {
    const [messages, setMessages] = useState([])
    const [input, setInput] = useState("")
    const [typing, setTyping] = useState(false)
    const [ragEnabled, setRagEnabled] = useState(false)
    const bottomRef = useRef(null)
    const greeted = useRef(false)

    const addMessage = useCallback((role, text, link = null, ragUsed = false) => {
        setMessages(prev => [...prev, { role, text, link, ragUsed, time: timeNow() }])
    }, [])

    async function doSend(text) {
        const message = (text || input).trim()
        if (!message || typing) return

        addMessage("user", message)
        if (!text) setInput("")

        setTyping(true)
        try {
            const data = await sendMessage(message)
            addMessage("bot", data.response, data.link, data.rag_used)
        } catch (err) {
            if (err instanceof SessionExpiredError) {
                onSessionExpired?.()
                return
            }
            addMessage("bot", "Connection error. Please try again.")
        } finally {
            setTyping(false)
        }
    }

    function handleInput(e) {
        setInput(e.target.value)
        e.target.style.height = "auto"
        e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px"
    }

    function handleKey(e) {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault()
            doSend()
        }
    }

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" })
    }, [messages, typing])

    // StrictMode runs effects twice in dev
    useEffect(() => {
        if (greeted.current) return
        greeted.current = true

        addMessage("bot", GREETING)
        checkHealth()
            .then(health => setRagEnabled(health.rag_enabled))
            .catch(() => {})
    }, [addMessage])

    return {
        messages, input, typing, ragEnabled,
        charCount: input.length,
        bottomRef,
        doSend, handleInput, handleKey,
    }
}