/** Summary of form errors with links that focus each field. `prefix` is the id prefix of the fields. */
export default function ErrorSummary({ errors, prefix }) {
  const list = Object.entries(errors).filter(([, m]) => m);
  if (!list.length) return null;
  return (
    <div className="error-summary" role="alert">
      <strong>Please fix {list.length === 1 ? 'one thing' : `${list.length} things`}:</strong>
      <ul>
        {list.map(([k, m]) => (
          <li key={k}><a href={`#${prefix}-${k}`} onClick={(e) => { e.preventDefault(); document.getElementById(`${prefix}-${k}`)?.focus(); }}>{m}</a></li>
        ))}
      </ul>
    </div>
  );
}
export const focusField = (prefix, errors) => {
  const first = Object.keys(errors).find((k) => errors[k]);
  if (first) document.getElementById(`${prefix}-${first}`)?.focus();
};
