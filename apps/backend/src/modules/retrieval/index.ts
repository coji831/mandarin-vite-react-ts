/**
 * @file apps/backend/src/modules/retrieval/index.ts
 * @description Retrieval module barrel: the Retriever seam, its types and the
 * v1 deterministic implementation (Epic 42 / Story 42-1).
 */
export { DeterministicRetriever } from "./services/DeterministicRetriever.js";
export { WordContentRepository } from "./repositories/WordContentRepository.js";
export { GrammarContentRepository } from "./repositories/GrammarContentRepository.js";
export type {
  PhaseScope,
  RetrievalQuery,
  RetrievalHit,
  RetrievalMatchedBy,
  RetrievalConfidence,
  RetrievalResult,
  RetrievalContentSource,
  RetrievalWordCandidate,
  RetrievalGrammarContentSource,
  RetrievalGrammarCandidate,
  Retriever,
} from "./types/index.js";
