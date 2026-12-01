// The page each role starts on: players play, admins manage
export const homeFor = (role) => (role === "admin" ? "/admin" : "/");
