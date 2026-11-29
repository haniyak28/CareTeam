// Single source of truth for the HTTP API: command name -> [method, path template].
// The server matches requests with it; the browser's HTTP client builds requests from it.
export const ENDPOINTS = {
  updateMe: ['PATCH', '/api/me'],
  addCategory: ['POST', '/api/me/categories'],
  removeCategory: ['POST', '/api/me/categories/remove'],
  createDependent: ['POST', '/api/dependents'],
  joinDependent: ['POST', '/api/dependents/join'],
  updateDependent: ['PATCH', '/api/dependents/:id'],
  addTask: ['POST', '/api/tasks'],
  updateTask: ['PATCH', '/api/tasks/:id'],
  deleteTask: ['DELETE', '/api/tasks/:id'],
  assignTask: ['POST', '/api/tasks/:id/assign'],
  claimTask: ['POST', '/api/tasks/:id/claim'],
  requestCover: ['POST', '/api/tasks/:id/cover'],
  cancelCover: ['DELETE', '/api/tasks/:id/cover'],
  completeTask: ['POST', '/api/tasks/:id/complete'],
  undoComplete: ['POST', '/api/tasks/:id/undo-complete'],
  addComment: ['POST', '/api/tasks/:id/comments'],
  postUpdate: ['POST', '/api/updates'],
  setAvailability: ['PUT', '/api/availability/:date'],
  markNotificationsRead: ['POST', '/api/notifications/read'],
};

/** Fill `:params` in a template from a payload. */
export const buildPath = (template, payload = {}) =>
  template.replace(/:(\w+)/g, (_, k) => encodeURIComponent(payload[k] ?? ''));

/** Match a concrete request against the table. Returns { type, params } or null. */
export function matchEndpoint(method, pathname) {
  for (const [type, [m, template]] of Object.entries(ENDPOINTS)) {
    if (m !== method) continue;
    const names = [];
    const re = new RegExp('^' + template.replace(/:(\w+)/g, (_, k) => { names.push(k); return '([^/]+)'; }) + '$');
    const hit = re.exec(pathname);
    if (hit) return { type, params: Object.fromEntries(names.map((n, i) => [n, decodeURIComponent(hit[i + 1])])) };
  }
  return null;
}
