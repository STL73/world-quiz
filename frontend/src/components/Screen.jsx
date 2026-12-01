// A play screen's column: a phone's full width, and about 480px centred on anything wider
function Screen({ className = "", children }) {
  return <main className={`mx-auto flex min-h-dvh w-full max-w-120 flex-col px-5 py-6 ${className}`}>{children}</main>;
}

export default Screen;
