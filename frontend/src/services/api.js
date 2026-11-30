import { getToken, clearToken } from "./auth"

const API_URL = import.meta.env.VITE_API_URL || ""

export class SessionExpiredError extends Error {}

async function request(path, options = {}) {
    const headers = { "Content-Type": "application/json" }

    const token = getToken()
    if (token) {
        headers.Authorization = "Bearer " + token
    }

    const res = await fetch(API_URL + path, { ...options, headers })

    // login returns 401 for a bad password too, so only treat it as expired if we sent a token
    if (res.status === 401 && token) {
        clearToken()
        throw new SessionExpiredError("Session expired, please sign in again")
    }

    if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(errorMessage(data, res.status))
    }

    return res.json()
}

function errorMessage(data, status) {
    if (!data || !data.detail) {
        return `Something went wrong (${status})`
    }

    // pydantic validation errors come back as a list
    if (Array.isArray(data.detail)) {
        return data.detail[0].msg
    }

    return data.detail
}

function post(path, body) {
    return request(path, { method: "POST", body: JSON.stringify(body) })
}

export function sendMessage(message) {
    return post("/chat", { message })
}

export function login(email, password) {
    return post("/auth/login", { email, password })
}

export function register(email, password) {
    return post("/auth/register", { email, password })
}

export function getStats() {
    return request("/stats")
}

export function checkHealth() {
    return request("/")
}
