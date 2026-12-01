// Re-mounted on every navigation: the form column rises in while the masthead stays still.
export default function AuthTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-rise">{children}</div>;
}
