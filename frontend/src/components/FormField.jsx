import { useId } from "react";

// A labelled input with a hint, or the server's message for it, read out with the field
function FormField({ label, hint, error, ...inputProps }) {
  const id = useId();
  const noteId = `${id}-note`;
  const note = error ?? hint;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold uppercase tracking-wider text-muted">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? noteId : undefined}
        className="min-h-12 rounded-xl border border-white/14 bg-white/6 px-4 text-[15px] text-ink aria-invalid:border-coral"
        {...inputProps}
      />
      {note && (
        <p id={noteId} className={`text-sm ${error ? "text-coral" : "text-muted"}`}>
          {note}
        </p>
      )}
    </div>
  );
}

export default FormField;
