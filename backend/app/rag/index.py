"""Load documents, split them into chunks and store them in a FAISS index.

Check it from the backend folder:  python -m app.rag.index
"""
import re
from functools import lru_cache

from langchain_community.vectorstores import FAISS
from langchain_community.vectorstores.utils import DistanceStrategy
from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter
from pypdf import PdfReader

from app.data_pipeline import BACKEND_DIR
from app.rag.embeddings import LsaEmbeddings

KNOWLEDGE_DIR = BACKEND_DIR / "knowledge"


def load_markdown(path) -> list[Document]:
    """Our .md files begin with Title, Source and URL, followed by ## sections."""
    header, *sections = re.split(r"^## ", path.read_text(encoding="utf-8"), flags=re.MULTILINE)
    info = dict(line.split(":", 1) for line in header.splitlines() if ":" in line)
    base = {key.lower(): info.get(key, "").strip() for key in ("Title", "Source", "URL")}
    documents = []
    for section in sections:
        heading, _, body = section.partition("\n")
        documents.append(Document(body.strip(), metadata={**base, "section": heading.strip()}))
    return documents


def load_pdf(path) -> list[Document]:
    """Any PDF placed in backend/knowledge is indexed page by page."""
    title = path.stem.replace("_", " ")
    pages = [(number, page.extract_text() or "") for number, page in enumerate(PdfReader(path).pages, 1)]
    return [
        Document(text, metadata={"title": title, "source": path.name, "url": "", "section": f"Page {number}"})
        for number, text in pages
        if text.strip()
    ]


def load_documents() -> list[Document]:
    documents = []
    for path in sorted(KNOWLEDGE_DIR.iterdir()):
        if path.suffix == ".md":
            documents += load_markdown(path)
        elif path.suffix == ".pdf":
            documents += load_pdf(path)
    return documents


def with_heading(chunk: Document) -> str:
    """Add the headings to the embedded text. The section name is repeated
    because it describes the topic better than any single sentence."""
    title, section = chunk.metadata["title"], chunk.metadata["section"]
    return f"{title}. {section}. {section}. {chunk.page_content}"


@lru_cache
def get_index() -> FAISS:
    """Build the index once, when the first question arrives."""
    # The overlap repeats a little text so an idea is not cut in half.
    splitter = RecursiveCharacterTextSplitter(chunk_size=600, chunk_overlap=100)
    chunks = splitter.split_documents(load_documents())
    texts = [with_heading(chunk) for chunk in chunks]
    metadata = [{**chunk.metadata, "text": chunk.page_content} for chunk in chunks]
    return FAISS.from_texts(
        texts, LsaEmbeddings(texts), metadata, distance_strategy=DistanceStrategy.MAX_INNER_PRODUCT
    )


if __name__ == "__main__":
    index = get_index()
    print(f"Indexed {index.index.ntotal} chunks from {KNOWLEDGE_DIR.name}/")
    for document, score in index.similarity_search_with_score("Why is demand high at 8 am?", k=3):
        print(f"{score:.2f}  {document.metadata['title']} > {document.metadata['section']}")
