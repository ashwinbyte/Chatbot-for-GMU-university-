import AuthForm from "../components/AuthForm"
import { login } from "../services/api"
import { saveToken } from "../services/auth"

export default function LoginPage({ onSignedIn, onShowRegister }) {
    async function handleLogin(email, password) {
        const { access_token } = await login(email, password)
        saveToken(access_token)
        onSignedIn()
    }

    return (
        <AuthForm
            title="Sign in"
            subtitle="Sign in to ask the GMU Resource Assistant."
            submitLabel="Sign in"
            isNewAccount={false}
            onSubmit={handleLogin}
            switchPrompt="New here?"
            switchLabel="Create an account"
            onSwitch={onShowRegister}
        />
    )
}