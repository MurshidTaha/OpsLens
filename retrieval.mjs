// Retrieval, ranking and evaluation are independent of the UI and model runtime.
export const tokenize = text => String(text).toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];

export function buildBM25(documents, { k1 = 1.2, b = 0.75 } = {}) {
  const postings = documents.map(d => {
    const terms = tokenize(`${d.title} ${d.text}`);
    const counts = new Map();
    for (const term of terms) counts.set(term, (counts.get(term) || 0) + 1);
    return { id: d.id, length: terms.length, counts };
  });
  const df = new Map();
  for (const d of postings) for (const term of d.counts.keys()) df.set(term, (df.get(term) || 0) + 1);
  const average = postings.reduce((sum, doc) => sum + doc.length, 0) / postings.length || 1;
  return query => {
    const terms = [...new Set(tokenize(query))];
    return sortRankings(postings.map(d => ({ id: d.id, score: terms.reduce((total, term) => {
      const frequency = d.counts.get(term) || 0;
      if (!frequency) return total;
      const idf = Math.log(1 + (postings.length - df.get(term) + 0.5) / (df.get(term) + 0.5));
      return total + idf * frequency * (k1 + 1) / (frequency + k1 * (1 - b + b * d.length / average));
    }, 0) })).filter(item => item.score > 0));
  };
}

export function sortRankings(items) {
  return items.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

export function rankDense(documents, vectors, queryVector) {
  if (documents.length !== vectors.length || !queryVector?.length) throw new Error('Embedding shape mismatch.');
  const qNorm = Math.sqrt(queryVector.reduce((sum, x) => sum + x * x, 0));
  return sortRankings(documents.map((document, i) => {
    const vector = vectors[i];
    if (vector.length !== queryVector.length) throw new Error('Embedding dimensions differ.');
    let dot = 0, norm = 0;
    for (let j = 0; j < vector.length; j++) { dot += vector[j] * queryVector[j]; norm += vector[j] * vector[j]; }
    const score = dot / (Math.sqrt(norm) * qNorm || 1);
    if (!Number.isFinite(score)) throw new Error('Invalid embedding values.');
    return { id: document.id, score };
  }));
}

export function fuseRankings(lists, constant = 60) {
  const scores = new Map();
  for (const list of lists) list.forEach(({ id }, rank) => scores.set(id, (scores.get(id) || 0) + 1 / (constant + rank + 1)));
  return sortRankings([...scores].map(([id, score]) => ({ id, score })));
}


