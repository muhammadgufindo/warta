// Re-mounted on every navigation, so each page's content rises in under the fixed sidebar.
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-rise">{children}</div>;
}
