/**
 * Compatibility route for the complete original Inkpad application.
 * The original app remains intact in public/inkpad.html so its existing
 * DOM-driven tools, IndexedDB database, pointer handling and UI continue
 * to work while the internals are migrated in later stages.
 */
export default function HomePage() {
  return (
    <main className="inkpad-shell" aria-label="Inkpad workspace">
      <iframe
        className="inkpad-frame"
        src="/inkpad.html"
        title="Inkpad workspace"
        allow="clipboard-read; clipboard-write; microphone"
      />
    </main>
  );
}
