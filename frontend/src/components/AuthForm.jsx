import { useState } from "react"

export default function AuthForm({
    title,
    subtitle,
    submitLabel,
    isNewAccount,
    onSubmit,
    switchPrompt,
    switchLabel,
    onSwitch,
}) {
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [error, setError] = useState("")
    const [submitting, setSubmitting] = useState(false)

    async function handleSubmit(event) {
        event.preventDefault()
        setError("")
        setSubmitting(true)

        try {
            await onSubmit(email.trim(), password)
        } catch (err) {
            setError(err.message)
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="auth-page">
            <form className="auth-card" onSubmit={handleSubmit}>
                <h1 className="auth-title">{title}</h1>
                <p className="auth-subtitle">{subtitle}</p>

                <label className="auth-field">
                    Email
                    <input
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        autoComplete="email"
                        required
                    />
                </label>

                <label className="auth-field">
                    Password
                    <input
                        type="password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        minLength={isNewAccount ? 8 : undefined}
                        maxLength={72}
                        autoComplete={isNewAccount ? "new-password" : "current-password"}
                        required
                    />
                </label>

                {error && <p className="auth-error" role="alert">{error}</p>}

                <button className="auth-submit" type="submit" disabled={submitting}>
                    {submitting ? "Please wait..." : submitLabel}
                </button>

                <p className="auth-switch">
                    {switchPrompt}{" "}
                    <button type="button" onClick={onSwitch}>{switchLabel}</button>
                </p>
            </form>
        </div>
    )
}