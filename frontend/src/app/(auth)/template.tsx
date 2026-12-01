// Re-mounted on every navigation: the form's parts rise in one after another while the scene plays.
export default function AuthTemplate({ children }: { children: React.ReactNode }) {
  return <div className="stagger-page">{children}</div>;
}
