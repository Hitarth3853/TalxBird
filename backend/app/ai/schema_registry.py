import logging
from typing import Dict, Any, Optional
from sqlalchemy import select
from app.models import AISchemaRegistry

logger = logging.getLogger(__name__)

class SchemaRegistry:
    """Central repository for JSON schemas for structured output generation."""
    
    _SCHEMA_CACHE = {}

    @staticmethod
    async def get_schema(schema_name: str, version: Optional[str] = None, db=None) -> Optional[Dict[str, Any]]:
        """
        Fetches the schema from cache or database. 
        If version is None, fetches the latest version based on creation date.
        """
        cache_key = f"{schema_name}_{version if version else 'latest'}"
        if cache_key in SchemaRegistry._SCHEMA_CACHE:
            return SchemaRegistry._SCHEMA_CACHE[cache_key]

        if not db:
            logger.warning(f"No DB session provided to SchemaRegistry for {schema_name}.")
            return None

        try:
            query = select(AISchemaRegistry).where(AISchemaRegistry.schema_name == schema_name)
            if version:
                query = query.where(AISchemaRegistry.version == version)
            else:
                query = query.order_by(AISchemaRegistry.created_at.desc())

            result = await db.execute(query)
            schema_record = result.scalars().first()
            
            if schema_record:
                SchemaRegistry._SCHEMA_CACHE[cache_key] = schema_record.json_schema
                return schema_record.json_schema
                
            logger.warning(f"Schema {schema_name} not found in DB.")
        except Exception as e:
            logger.error(f"Failed to fetch schema from DB: {e}")
            
        return None

    @staticmethod
    async def register_schema(schema_name: str, version: str, json_schema: Dict[str, Any], db) -> None:
        """Registers a new schema version in the database."""
        try:
            new_schema = AISchemaRegistry(
                schema_name=schema_name,
                version=version,
                json_schema=json_schema
            )
            db.add(new_schema)
            await db.commit()
            
            # Invalidate cache for 'latest'
            cache_key = f"{schema_name}_latest"
            if cache_key in SchemaRegistry._SCHEMA_CACHE:
                del SchemaRegistry._SCHEMA_CACHE[cache_key]
                
        except Exception as e:
            logger.error(f"Failed to register schema: {e}")
            raise e
