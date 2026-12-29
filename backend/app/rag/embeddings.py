"""Small embeddings that run anywhere, with no download and no API key.

The method is Latent Semantic Analysis (LSA). TF-IDF turns text into word
weights, then SVD compresses those weights into a short dense vector. Texts about
the same topic get vectors that point in similar directions. It uses very little
memory, which suits a small free server.
"""
import re

import numpy as np
from langchain_core.embeddings import Embeddings
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS, TfidfVectorizer


class LsaEmbeddings(Embeddings):
    def __init__(self, corpus: list[str], dimensions: int = 24):
        # Very common words such as "the" are ignored.
        common = sorted({self._simplify(word) for word in ENGLISH_STOP_WORDS})
        self.tfidf = TfidfVectorizer(stop_words=common, sublinear_tf=True, preprocessor=self._simplify)
        weights = self.tfidf.fit_transform(corpus)
        self.svd = TruncatedSVD(n_components=min(dimensions, len(corpus) - 1), random_state=42)
        self.svd.fit(weights)

    @staticmethod
    def _simplify(text: str) -> str:
        """Lower-case and trim common endings, so "peaks" and "peak" match."""
        words = re.findall(r"[a-z]+", text.lower())
        return " ".join(re.sub(r"(?<=[a-z]{4})(ations?|ing|ed|es|e|s)$", "", word) for word in words)

    def known_share(self, question: str) -> float:
        """The share of the question's main words that our documents contain."""
        words = set(self.tfidf.build_analyzer()(question))
        return len(words & set(self.tfidf.vocabulary_)) / len(words) if words else 0.0

    def _embed(self, texts: list[str]) -> np.ndarray:
        vectors = self.svd.transform(self.tfidf.transform(texts))
        lengths = np.linalg.norm(vectors, axis=1, keepdims=True)
        # Length 1 makes the dot product equal to cosine similarity.
        return vectors / np.where(lengths == 0, 1, lengths)

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return self._embed(texts).tolist()

    def embed_query(self, text: str) -> list[float]:
        return self._embed([text])[0].tolist()
