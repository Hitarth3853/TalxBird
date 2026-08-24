from __future__ import annotations

import os
import json
import redis
import redis.asyncio as aioredis
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..dependencies import get_current_user
from ..models import Notification
from ..schemas import NotificationResponse
from ..auth import decode_access_token
from app.security.secrets_manager import SecretsManager

router = APIRouter(prefix='/notifications', tags=['notifications'])

REDIS_URL = SecretsManager.get_secret('REDIS_URL', 'redis://localhost:6379/0')
r_sync = redis.from_url(REDIS_URL)

class NotificationConnectionManager:
    def __init__(self):
        # Maps user_id (str) -> list of WebSocket connections
        self.active_connections: dict[str, list[WebSocket]] = {}

    async def connect(self, user_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active_connections.setdefault(user_id, []).append(websocket)

    def disconnect(self, user_id: str, websocket: WebSocket) -> None:
        if user_id in self.active_connections:
            if websocket in self.active_connections[user_id]:
                self.active_connections[user_id].remove(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]

    async def broadcast_to_user(self, user_id: str, message: dict) -> None:
        connections = self.active_connections.get(user_id, [])
        for connection in connections:
            try:
                await connection.send_text(json.dumps(message))
            except Exception:
                pass

manager = NotificationConnectionManager()

async def redis_listener():
    """Listens for notifications published to Redis and broadcasts them to active websockets."""
    try:
        r = aioredis.from_url(REDIS_URL)
        pubsub = r.pubsub()
        await pubsub.subscribe('notifications_channel')
        async for message in pubsub.listen():
            if message['type'] == 'message':
                try:
                    data = json.loads(message['data'])
                    msg_type = data.get('type')
                    user_id = data.get('user_id')
                    if msg_type == 'new_notification':
                        notif_data = data.get('notification')
                        await manager.broadcast_to_user(user_id, {
                            'type': 'new_notification',
                            'notification': notif_data
                        })
                    elif msg_type == 'mark_read':
                        notification_id = data.get('notification_id')
                        await manager.broadcast_to_user(user_id, {
                            'type': 'mark_read',
                            'notification_id': notification_id
                        })
                except Exception as parse_err:
                    print(f"[Redis Listener] Parse error: {parse_err}")
    except Exception as e:
        print(f"[Redis Listener] Connection error: {e}")

def serialize_notification(notif: Notification) -> dict:
    return {
        'id': str(notif.id),
        'userId': str(notif.user_id),
        'title': notif.title,
        'message': notif.message,
        'read': notif.read,
        'createdAt': notif.created_at.isoformat() if notif.created_at else None,
        'type': notif.type,
    }

async def broadcast_new_notification(user_id: str, notif: Notification) -> None:
    # Publish to Redis channel to reach all instances/processes
    try:
        r_sync.publish('notifications_channel', json.dumps({
            'type': 'new_notification',
            'user_id': user_id,
            'notification': serialize_notification(notif)
        }))
    except Exception as e:
        print(f"[Redis Publish] Error publishing notification: {e}")

async def broadcast_mark_read(user_id: str, notification_id: str) -> None:
    try:
        r_sync.publish('notifications_channel', json.dumps({
            'type': 'mark_read',
            'user_id': user_id,
            'notification_id': notification_id
        }))
    except Exception as e:
        print(f"[Redis Publish] Error publishing mark_read: {e}")


@router.websocket('/ws')
async def websocket_endpoint(websocket: WebSocket, token: str | None = None):
    if not token:
        token = websocket.cookies.get("access_token")
    if not token:
        await websocket.close(code=4003)
        return
        
    payload = decode_access_token(token)
    if payload is None or 'id' not in payload:
        await websocket.close(code=4003)
        return
        
    user_id = payload['id']
    await manager.connect(user_id, websocket)
    try:
        while True:
            # Keep connection alive
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(user_id, websocket)


@router.get('/user/{user_id}', response_model=list[NotificationResponse])
async def get_notifications(user_id: str, current_user=Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if current_user.id != user_id:
        raise HTTPException(status_code=403, detail='Forbidden')
    result = await db.execute(select(Notification).where(Notification.user_id == user_id).order_by(Notification.created_at.desc()))
    return result.scalars().all()


@router.patch('/{notification_id}/read', response_model=NotificationResponse)
async def mark_read(notification_id: str, current_user=Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Notification).where(Notification.id == notification_id, Notification.user_id == current_user.id))
    notification = result.scalar_one_or_none()
    if notification is None:
        raise HTTPException(status_code=404, detail='Notification not found')
    notification.read = True
    db.add(notification)
    await db.commit()
    await db.refresh(notification)
    
    # Broadcast sync read state
    await broadcast_mark_read(current_user.id, notification_id)
    
    return notification
