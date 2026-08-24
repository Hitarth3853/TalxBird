from __future__ import annotations

from typing import Dict, List
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy import select

from ..database import AsyncSessionLocal
from ..models import ChatMessage

router = APIRouter(tags=['chat'])

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, room: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active_connections.setdefault(room, []).append(websocket)

    def disconnect(self, room: str, websocket: WebSocket) -> None:
        connections = self.active_connections.get(room, [])
        if websocket in connections:
            connections.remove(websocket)
            if not connections:
                del self.active_connections[room]

    async def broadcast(self, room: str, message: str) -> None:
        for connection in self.active_connections.get(room, []):
            await connection.send_text(message)

manager = ConnectionManager()

@router.websocket('/ws')
async def websocket_endpoint(websocket: WebSocket, room: str = 'global'):
    await manager.connect(room, websocket)
    
    # Load and transmit recent message history (last 50 entries) on connection
    try:
        async with AsyncSessionLocal() as db:
            result = await db.execute(
                select(ChatMessage)
                .where(ChatMessage.room == room)
                .order_by(ChatMessage.timestamp.asc())
                .limit(50)
            )
            history = result.scalars().all()
            for msg in history:
                await websocket.send_text(f"{msg.sender_name}: {msg.message}")
    except Exception as e:
        print(f"[WebSocket] Error loading chat history: {e}")

    try:
        while True:
            text = await websocket.receive_text()
            
            # Broadcast to all active sockets in the room
            await manager.broadcast(room, text)
            
            # Save the chat message to the database
            try:
                if ": " in text:
                    sender, msg_content = text.split(": ", 1)
                else:
                    sender, msg_content = "System", text
                    
                async with AsyncSessionLocal() as db:
                    db_msg = ChatMessage(
                        room=room,
                        sender_name=sender,
                        message=msg_content
                    )
                    db.add(db_msg)
                    await db.commit()
            except Exception as db_err:
                print(f"[WebSocket] Error saving message to database: {db_err}")
                
    except WebSocketDisconnect:
        manager.disconnect(room, websocket)
