export default function Carregando() {
  return (
    <div role="status" className="grid gap-4">
      <span className="sr-only">Carregando</span>
      <div className="h-9 w-56 animate-pulse rounded bg-kraft/60" />
      <div className="h-24 animate-pulse rounded-lg bg-kraft/40" />
      <div className="h-80 animate-pulse rounded-lg bg-kraft/40" />
    </div>
  );
}
