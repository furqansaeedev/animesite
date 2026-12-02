export function toURLSearchParams(searchParams) {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(searchParams ?? {})) {
    if (Array.isArray(value)) {
      for (const entry of value) {
        if (entry != null) params.append(key, String(entry));
      }
    } else if (value != null) {
      params.set(key, String(value));
    }
  }

  return params;
}

export function buildPathWithParams(basePath, params) {
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}
