/** Two-step delete: open, then confirm. */
export function DeleteBox({ action, id, what, note }: { action: (form: FormData) => Promise<void>; id: string; what: string; note?: string }) {
  return (
    <details className="adm-delete">
      <summary>Delete this {what}</summary>
      <p className="adm-muted">It leaves the website and moves to Deleted items, where it can be restored. {note}</p>
      <form action={action}>
        <input type="hidden" name="id" value={id} />
        <button type="submit" className="adm-btn adm-btn-danger">
          Yes, delete
        </button>
      </form>
    </details>
  );
}
