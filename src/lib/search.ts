export function matchesSearch(name: string, query: string): boolean {
  const normalizedQuery = query.trim().toLocaleLowerCase()
  return name.toLocaleLowerCase().includes(normalizedQuery)
}
