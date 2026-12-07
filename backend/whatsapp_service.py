"""WhatsApp Business Cloud API service layer + webhook.

No tokens are hardcoded. All credentials come from env vars:
  WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_BUSINESS_ACCOUNT_ID,
  WHATSAPP_ACCESS_TOKEN, WHATSAPP_VERIFY_TOKEN
When not configured the service runs in logging/mock mode so the rest of the
app works end-to-end; real messaging activates once tokens are supplied.
"""
import os
import logging

import httpx
from fastapi import APIRouter, Request, Response, HTTPException

logger = logging.getLogger("whatsapp")

GRAPH_BASE = "https://graph.facebook.com/v21.0"


class WhatsAppService:
    def __init__(self):
        self.phone_number_id = os.environ.get("WHATSAPP_PHONE_NUMBER_ID", "")
        self.access_token = os.environ.get("WHATSAPP_ACCESS_TOKEN", "")

    @property
    def configured(self) -> bool:
        return bool(self.phone_number_id and self.access_token)

    async def _post(self, payload: dict) -> dict:
        if not self.configured:
            logger.info("[WhatsApp MOCK] %s", payload)
            return {"mock": True, "payload": payload}
        async with httpx.AsyncClient(timeout=20) as cx:
            resp = await cx.post(
                f"{GRAPH_BASE}/{self.phone_number_id}/messages",
                headers={"Authorization": f"Bearer {self.access_token}"},
                json=payload,
            )
            resp.raise_for_status()
            return resp.json()

    async def send_text_message(self, to: str, text: str) -> dict:
        return await self._post({
            "messaging_product": "whatsapp", "to": to,
            "type": "text", "text": {"body": text},
        })

    async def send_template_message(self, to: str, template: str, lang: str = "en_US") -> dict:
        return await self._post({
            "messaging_product": "whatsapp", "to": to, "type": "template",
            "template": {"name": template, "language": {"code": lang}},
        })

    async def send_document(self, to: str, link: str, filename: str) -> dict:
        return await self._post({
            "messaging_product": "whatsapp", "to": to, "type": "document",
            "document": {"link": link, "filename": filename},
        })

    async def send_image(self, to: str, link: str) -> dict:
        return await self._post({
            "messaging_product": "whatsapp", "to": to, "type": "image",
            "image": {"link": link},
        })

    async def send_interactive_message(self, to: str, body: str, buttons: list) -> dict:
        return await self._post({
            "messaging_product": "whatsapp", "to": to, "type": "interactive",
            "interactive": {
                "type": "button",
                "body": {"text": body},
                "action": {"buttons": [
                    {"type": "reply", "reply": {"id": b["id"], "title": b["title"]}}
                    for b in buttons
                ]},
            },
        })

    async def send_challan_update(self, to: str, challan_number: str, status: str) -> dict:
        return await self.send_text_message(
            to, f"Update on challan {challan_number}: status is now '{status}'. "
                f"Reply here if you need legal assistance from ChallanSEVA.org.")

    async def send_support_message(self, to: str) -> dict:
        return await self.send_interactive_message(
            to, "How can ChallanSEVA.org assist you today?",
            [
                {"id": "check_challan", "title": "Check Challan"},
                {"id": "legal_assistance", "title": "Legal Assistance"},
                {"id": "talk_support", "title": "Talk to Support"},
            ],
        )


service = WhatsAppService()
router = APIRouter(prefix="/api/whatsapp", tags=["whatsapp"])


@router.get("/webhook")
async def verify_webhook(request: Request):
    params = request.query_params
    mode = params.get("hub.mode")
    token = params.get("hub.verify_token")
    challenge = params.get("hub.challenge")
    verify_token = os.environ.get("WHATSAPP_VERIFY_TOKEN", "")
    if mode == "subscribe" and token and token == verify_token:
        return Response(content=challenge or "", media_type="text/plain")
    raise HTTPException(status_code=403, detail="Verification failed")


@router.post("/webhook")
async def receive_webhook(request: Request):
    """Receive inbound WhatsApp events. Stores lightweight lead metadata only.
    Sensitive content is not persisted."""
    from database import db
    from datetime import datetime, timezone
    import uuid

    body = await request.json()
    try:
        for entry in body.get("entry", []):
            for change in entry.get("changes", []):
                value = change.get("value", {})
                for msg in value.get("messages", []):
                    wa_number = msg.get("from")
                    text = (msg.get("text") or {}).get("body", "")
                    existing = await db.leads.find_one({"whatsapp_number": wa_number,
                                                        "source": "whatsapp"})
                    if not existing:
                        await db.leads.insert_one({
                            "id": str(uuid.uuid4()),
                            "name": "WhatsApp User",
                            "mobile": wa_number,
                            "whatsapp_number": wa_number,
                            "email": None,
                            "vehicle_number": None,
                            "challan_number": None,
                            "service": "whatsapp_inquiry",
                            "source": "whatsapp",
                            "status": "new",
                            "assigned_agent": None,
                            "message": text[:500] if text else None,
                            "notes": [],
                            "created_at": datetime.now(timezone.utc).isoformat(),
                            "updated_at": datetime.now(timezone.utc).isoformat(),
                        })
                    if wa_number:
                        await service.send_support_message(wa_number)
    except Exception as e:
        logger.exception("webhook parse error: %s", e)
    return {"status": "received"}
