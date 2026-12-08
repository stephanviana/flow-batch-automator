export const formats = [];
let definitions = [];

export async function reloadFormats(api) {
  const catalog = await api('/manage/formats');
  if (!Array.isArray(catalog.formats))
    throw new Error(
      'O aplicativo não forneceu um catálogo de formatos válido.',
    );
  const next = catalog.formats.map((entry) => {
    if (typeof entry.id !== 'string' || typeof entry.name !== 'string')
      throw new Error('Há uma definição de formato inválida no catálogo.');
    return entry;
  });
  definitions = next;
  formats.splice(
    0,
    formats.length,
    ...next.map((entry) => [entry.id, entry.name]),
  );
  return next.length;
}

export function formatDefinition(id) {
  return definitions.find((entry) => entry.id === id);
}
