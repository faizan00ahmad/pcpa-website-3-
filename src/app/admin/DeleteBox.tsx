/** Two-step delete: open, then confirm. */
export function DeleteBox({ action, id, what, note }: { action: (form: FormData) => Promise<void>; id: string; what: string; note?: string }) {
  return (
    <details className="adm-delete">
      <summary>Delete this {what}</summary>
      <p className="adm-error">This cannot be undone. {note}</p>
      <form action={action}>
        <input type="hidden" name="id" value={id} />
        <button type="submit" className="adm-btn adm-btn-danger">
          Yes, delete
        </button>
      </form>
    </details>
  );
}
