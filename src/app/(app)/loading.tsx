export default function AppLoading() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="h-8 w-56 rounded-xl bg-secondary" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 rounded-2xl bg-card border border-border" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="h-72 rounded-2xl bg-card border border-border" />
        <div className="h-72 rounded-2xl bg-card border border-border" />
      </div>
    </div>
  );
}
