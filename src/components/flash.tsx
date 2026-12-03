// Shows ?error= or ?message= that server actions redirect back with.
export async function Flash({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const message = typeof params.message === "string" ? params.message : null;
  if (!error && !message) return null;

  return error ? (
    <p role="alert" className="rounded-lg border border-crimson/30 bg-crimson/5 px-4 py-3 text-sm text-crimson">
      {error}
    </p>
  ) : (
    <p role="status" className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
      {message}
    </p>
  );
}
