import AuthForm from "../components/AuthForm"
import { login, register } from "../services/api"
import { saveToken } from "../services/auth"

export default function RegisterPage({ onSignedIn, onShowLogin }) {
    // sign them straight in so they don't have to type it all again
    async function handleRegister(email, password) {
        await register(email, password)
        const { access_token } = await login(email, password)
        saveToken(access_token)
        onSignedIn()
    }

    return (
        <AuthForm
            title="Create an account"
            subtitle="Any email works. It's only used to sign you in."
            submitLabel="Create account"
            isNewAccount={true}
            onSubmit={handleRegister}
            switchPrompt="Already have an account?"
            switchLabel="Sign in"
            onSwitch={onShowLogin}
        />
    )
}