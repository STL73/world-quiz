import { useState } from "react";
import { Link } from "react-router-dom";
import AuthCard from "../components/AuthCard.jsx";
import Button from "../components/Button.jsx";
import FormField from "../components/FormField.jsx";
import { fieldErrors } from "../lib/api.js";

// Makes a player account and logs it in. Once the account arrives, GuestOnly moves them on
function SignUp({ signUp }) {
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
      await signUp({ name: form.get("name"), email: form.get("email"), password: form.get("password") });
    } catch (error) {
      setErrors(fieldErrors(error));
      // Too many sign-ups or a lost connection belongs to no one field
      if (!error.details) setMessage(error.message);
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Create an account"
      footer={
        <>
          Already playing?{" "}
          <Link to="/login" className="font-semibold text-teal">
            Log in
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
        <FormField
          label="Player name"
          name="name"
          autoComplete="nickname"
          hint="3 to 20 characters. Other players will see it."
          error={errors.name}
        />
        <FormField label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          hint="8 to 72 characters."
          error={errors.password}
        />
        <Button type="submit" disabled={busy} className="mt-2">
          {busy ? "Creating your account…" : "Create account"}
        </Button>
      </form>
    </AuthCard>
  );
}

export default SignUp;
