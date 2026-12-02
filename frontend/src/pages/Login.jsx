import { useState } from "react";
import { Link } from "react-router-dom";
import AuthCard from "../components/AuthCard.jsx";
import Button from "../components/Button.jsx";
import FormField from "../components/FormField.jsx";
import { fieldErrors } from "../lib/api.js";

// Logs a player or an admin in. Once the account arrives, GuestOnly moves them on
function Login({ login }) {
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setErrors({});
    setMessage(null);
    try {
      await login({ email: form.get("email"), password: form.get("password") });
    } catch (error) {
      setErrors(fieldErrors(error));
      // A wrong password, a rate limit or a lost connection belongs to no one field
      if (!error.details) setMessage(error.message);
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Log in"
      footer={
        <>
          New here?{" "}
          <Link to="/sign-up" className="font-semibold text-teal">
            Create an account
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        {message && (
          <p role="alert" className="rounded-xl border border-coral/40 bg-coral/10 px-4 py-3 text-sm text-coral">
            {message}
          </p>
        )}
        <FormField label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
        <FormField label="Password" name="password" type="password" autoComplete="current-password" error={errors.password} />
        <Button type="submit" disabled={busy} className="mt-2">
          {busy ? "Logging in…" : "Log in"}
        </Button>
      </form>
    </AuthCard>
  );
}

export default Login;
