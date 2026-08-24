from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from sqlalchemy import select
import os
import numpy as np

class BaseEmbeddingStorage(ABC):
    """Abstract interface for storing and retrieving vector embeddings."""

    @abstractmethod
    async def store_embedding(self, db: Session, model_obj: Any) -> None:
        pass

    @abstractmethod
    async def search_similar(
        self, 
        db: Session, 
        model_class: Any, 
        query_embedding: List[float], 
        top_k: int = 5,
        filters: Optional[Dict[str, Any]] = None
    ) -> List[Dict[str, Any]]:
        pass

class JSONEmbeddingStorage(BaseEmbeddingStorage):
    """Fallback local implementation using JSON float arrays and NumPy cosine similarity."""
    
    async def store_embedding(self, db: Session, model_obj: Any) -> None:
        # Standard SQLAlchemy commit handles JSON storage natively.
        db.add(model_obj)
        db.commit()
        db.refresh(model_obj)

    async def search_similar(
        self, 
        db: Session, 
        model_class: Any, 
        query_embedding: List[float], 
        top_k: int = 5,
        filters: Optional[Dict[str, Any]] = None
    ) -> List[Dict[str, Any]]:
        
        query_stmt = select(model_class)
        if filters:
            for k, v in filters.items():
                query_stmt = query_stmt.where(getattr(model_class, k) == v)

        records_res = await db.execute(query_stmt)
        records = records_res.scalars().all()
        
        if not records or not query_embedding:
            return []

        q_vec = np.array(query_embedding)
        q_norm = np.linalg.norm(q_vec)
        if q_norm == 0:
            return []

        results = []
        for rec in records:
            if not rec.embedding:
                continue
            c_vec = np.array(rec.embedding)
            c_norm = np.linalg.norm(c_vec)
            if c_norm == 0:
                continue
            
            sim = np.dot(q_vec, c_vec) / (q_norm * c_norm)
            results.append((float(sim), rec))

        results.sort(key=lambda x: x[0], reverse=True)
        top_results = results[:top_k]

        return [{"similarity": sim, "record": rec} for sim, rec in top_results]

class PgVectorEmbeddingStorage(BaseEmbeddingStorage):
    """Production implementation using PostgreSQL pgvector."""
    
    async def store_embedding(self, db: Session, model_obj: Any) -> None:
        # Assumes the column is defined as Vector
        db.add(model_obj)
        db.commit()
        db.refresh(model_obj)

    async def search_similar(
        self, 
        db: Session, 
        model_class: Any, 
        query_embedding: List[float], 
        top_k: int = 5,
        filters: Optional[Dict[str, Any]] = None
    ) -> List[Dict[str, Any]]:
        # In a real pgvector setup, we would use model_class.embedding.cosine_distance(query_embedding)
        # However, to avoid import errors locally where pgvector isn't installed, we mock this path.
        raise NotImplementedError("PgVector is not active in this environment. Use JSONEmbeddingStorage.")

class StorageRouter:
    """Routes to the correct embedding storage implementation based on configuration."""
    
    _instance = None
    
    @classmethod
    def get_storage(cls) -> BaseEmbeddingStorage:
        if cls._instance is None:
            from app.security.secrets_manager import SecretsManager
            engine_type = SecretsManager.get_secret("VECTOR_DB_ENGINE", "json").lower()
            if engine_type == "pgvector":
                cls._instance = PgVectorEmbeddingStorage()
            else:
                cls._instance = JSONEmbeddingStorage()
        return cls._instance
