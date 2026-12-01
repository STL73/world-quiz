const LOOKS = {
  primary: "bg-teal text-bg hover:brightness-110",
  quiet: "border border-white/14 bg-white/6 text-ink hover:bg-white/10",
  danger: "border border-coral/50 text-coral hover:bg-coral/10",
};

// A button in one of three looks: primary (teal, one per screen), quiet, or danger (coral)
function Button({ look = "primary", type = "button", className = "", ...props }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 font-semibold transition disabled:cursor-not-allowed disabled:opacity-55 ${LOOKS[look]} ${className}`}
      {...props}
    />
  );
}

export default Button;
