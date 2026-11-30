import { useState } from "react"
import { getToken, clearToken } from "./services/auth"
import LoginPage from "./pages/LoginPage"
import RegisterPage from "./pages/RegisterPage"
import ChatPage from "./pages/ChatPage"

export default function App() {
    const [screen, setScreen] = useState(() => (getToken() ? "chat" : "login"))

    function signOut() {
        clearToken()
        setScreen("login")
    }

    if (screen === "chat") {
        return <ChatPage onSignOut={signOut} />
    }

    if (screen === "register") {
        return (
            <RegisterPage
                onSignedIn={() => setScreen("chat")}
                onShowLogin={() => setScreen("login")}
            />
        )
    }

    return (
        <LoginPage
            onSignedIn={() => setScreen("chat")}
            onShowRegister={() => setScreen("register")}
        />
    )
}