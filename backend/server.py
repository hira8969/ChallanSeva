import os
import uuid
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional, List

from fastapi import (FastAPI, APIRouter, HTTPException, Depends, UploadFile,
                     File, Form, Response)
from fastapi.responses import FileResponse
from starlette.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field

from database import db
import auth
import challan_service
import payment_service
import whatsapp_service

logging.basicConfig(level=logging.INFO,
                    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("challanseva")

UPLOAD_DIR = Path(__file__).parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)
ALLOWED_EXT = {".pdf", ".jpg", ".jpeg", ".png"}
MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MB

LEAD_STATUSES = ["new", "contacted", "documents_pending", "under_review",
                 "payment_pending", "in_progress", "resolved", "closed"]

app = FastAPI(title="ChallanSEVA.org API")
api = APIRouter(prefix="/api")


def now_iso():
    return datetime.now(timezone.utc).isoformat()


# ----------------------------- Models -----------------------------
class LeadCreate(BaseModel):
    name: str
    mobile: str
    email: Optional[EmailStr] = None
    vehicle_number: Optional[str] = None
    challan_number: Optional[str] = None
    service: str = "general"
    source: str = "website"
    message: Optional[str] = None
    subject: Optional[str] = None


class LeadUpdate(BaseModel):
    status: Optional[str] = None
    assigned_agent: Optional[str] = None
    note: Optional[str] = None


class ChallanCheckInput(BaseModel):
    search_type: str  # vehicle | licence | challan
    query: str
    state: Optional[str] = None
    mobile: Optional[str] = None
    email: Optional[EmailStr] = None


class OrderInput(BaseModel):
    service: str
    amount: int
    name: Optional[str] = None
    mobile: Optional[str] = None


class VerifyInput(BaseModel):
    order_id: str
    payment_id: str
    signature: str
    service: Optional[str] = None
    amount: Optional[int] = None


def _clean_lead(doc: dict) -> dict:
    doc.pop("_id", None)
    return doc


# ----------------------------- Public -----------------------------
@api.get("/")
async def root():
    return {"service": "ChallanSEVA.org", "status": "ok"}


@api.get("/config")
async def config():
    return {
        "whatsapp_number": os.environ.get("WHATSAPP_BUSINESS_NUMBER", ""),
        "support_email": os.environ.get("SUPPORT_EMAIL", ""),
        "support_phone": os.environ.get("SUPPORT_PHONE", ""),
        "challan_api_configured": challan_service.is_configured(),
        "payment_configured": payment_service.is_configured(),
        "razorpay_key_id": os.environ.get("RAZORPAY_KEY_ID", "") if payment_service.is_configured() else "",
        "whatsapp_api_configured": whatsapp_service.service.configured,
    }


@api.post("/leads")
async def create_lead(data: LeadCreate):
    lead = data.model_dump()
    lead.update({
        "id": str(uuid.uuid4()),
        "whatsapp_number": None,
        "status": "new",
        "assigned_agent": None,
        "notes": [],
        "created_at": now_iso(),
        "updated_at": now_iso(),
    })
    await db.leads.insert_one(dict(lead))
    return _clean_lead(lead)


@api.post("/contact")
async def contact(data: LeadCreate):
    data.source = "contact_form"
    return await create_lead(data)


@api.post("/challan/check")
async def challan_check(data: ChallanCheckInput):
    result = await challan_service.lookup(data.search_type, data.query)
    # Capture an inquiry lead so support can follow up (esp. when unavailable)
    lead = {
        "id": str(uuid.uuid4()),
        "name": "Challan Check",
        "mobile": data.mobile or "",
        "email": data.email,
        "vehicle_number": data.query if data.search_type == "vehicle" else None,
        "challan_number": data.query if data.search_type == "challan" else None,
        "service": "challan_check",
        "source": "challan_check",
        "subject": f"{data.search_type} lookup",
        "message": f"Lookup {data.search_type}={data.query} state={data.state} mode={result['mode']}",
        "whatsapp_number": None,
        "status": "new",
        "assigned_agent": None,
        "notes": [],
        "created_at": now_iso(),
        "updated_at": now_iso(),
    }
    if data.mobile:
        await db.leads.insert_one(dict(lead))
    return result


@api.post("/payment/create-order")
async def create_order(data: OrderInput):
    if data.amount <= 0:
        raise HTTPException(status_code=400, detail="Invalid amount")
    receipt = f"rcpt_{uuid.uuid4().hex[:12]}"
    order = await payment_service.create_order(data.amount, receipt)
    await db.payments.insert_one({
        "id": str(uuid.uuid4()),
        "order_id": order["order_id"],
        "service": data.service,
        "amount": data.amount,
        "name": data.name,
        "mobile": data.mobile,
        "status": "created",
        "mode": order["mode"],
        "created_at": now_iso(),
    })
    return order


@api.post("/payment/verify")
async def verify_payment(data: VerifyInput):
    ok = payment_service.verify_signature(data.order_id, data.payment_id, data.signature)
    if not ok:
        await db.payments.update_one({"order_id": data.order_id}, {"$set": {"status": "failed"}})
        raise HTTPException(status_code=400, detail="Payment verification failed")
    await db.payments.update_one(
        {"order_id": data.order_id},
        {"$set": {"status": "paid", "payment_id": data.payment_id, "paid_at": now_iso()}})
    return {"status": "success", "order_id": data.order_id, "payment_id": data.payment_id,
            "receipt_url": f"/api/payment/receipt/{data.order_id}"}


@api.get("/payment/receipt/{order_id}")
async def receipt(order_id: str):
    p = await db.payments.find_one({"order_id": order_id}, {"_id": 0})
    if not p:
        raise HTTPException(status_code=404, detail="Receipt not found")
    return p


@api.post("/upload")
async def upload(file: UploadFile = File(...), lead_id: Optional[str] = Form(None)):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_EXT:
        raise HTTPException(status_code=400, detail="Unsupported file type. Allowed: PDF, JPG, PNG")
    content = await file.read()
    if len(content) > MAX_FILE_BYTES:
        raise HTTPException(status_code=400, detail="File too large (max 10MB)")
    file_id = uuid.uuid4().hex
    stored_name = f"{file_id}{ext}"
    (UPLOAD_DIR / stored_name).write_bytes(content)
    doc = {
        "id": file_id,
        "stored_name": stored_name,
        "original_name": file.filename,
        "content_type": file.content_type,
        "size": len(content),
        "lead_id": lead_id,
        "created_at": now_iso(),
    }
    await db.documents.insert_one(dict(doc))
    doc.pop("_id", None)
    doc.pop("stored_name", None)
    return doc


# ----------------------------- Admin -----------------------------
@api.get("/admin/leads")
async def admin_leads(status: Optional[str] = None, source: Optional[str] = None,
                      search: Optional[str] = None,
                      user: dict = Depends(auth.require_roles(*auth.ROLES))):
    q = {}
    if status:
        q["status"] = status
    if source:
        q["source"] = source
    if search:
        q["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"mobile": {"$regex": search, "$options": "i"}},
            {"vehicle_number": {"$regex": search, "$options": "i"}},
            {"challan_number": {"$regex": search, "$options": "i"}},
        ]
    leads = await db.leads.find(q, {"_id": 0}).sort("created_at", -1).to_list(500)
    return leads


@api.get("/admin/leads/{lead_id}")
async def admin_lead(lead_id: str, user: dict = Depends(auth.require_roles(*auth.ROLES))):
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


@api.patch("/admin/leads/{lead_id}")
async def admin_update_lead(lead_id: str, data: LeadUpdate,
                            user: dict = Depends(auth.require_roles(
                                "super_admin", "admin", "support_agent", "legal_team"))):
    lead = await db.leads.find_one({"id": lead_id})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    update = {"updated_at": now_iso()}
    if data.status is not None:
        if data.status not in LEAD_STATUSES:
            raise HTTPException(status_code=400, detail="Invalid status")
        update["status"] = data.status
    if data.assigned_agent is not None:
        update["assigned_agent"] = data.assigned_agent
    ops = {"$set": update}
    if data.note:
        ops["$push"] = {"notes": {"by": user["email"], "text": data.note, "at": now_iso()}}
    await db.leads.update_one({"id": lead_id}, ops)
    return await db.leads.find_one({"id": lead_id}, {"_id": 0})


@api.get("/admin/stats")
async def admin_stats(user: dict = Depends(auth.require_roles(*auth.ROLES))):
    leads = await db.leads.find({}, {"_id": 0, "status": 1, "source": 1, "service": 1}).to_list(5000)
    total = len(leads)
    def count(pred):
        return sum(1 for l in leads if pred(l))
    return {
        "total_leads": total,
        "new_leads": count(lambda l: l.get("status") == "new"),
        "whatsapp_leads": count(lambda l: l.get("source") == "whatsapp"),
        "challan_requests": count(lambda l: l.get("source") == "challan_check"),
        "legal_assistance_requests": count(
            lambda l: "legal" in (l.get("service") or "")),
        "pending_cases": count(lambda l: l.get("status") in
                               ("new", "contacted", "documents_pending", "under_review",
                                "payment_pending", "in_progress")),
        "completed_cases": count(lambda l: l.get("status") in ("resolved", "closed")),
    }


@api.get("/admin/documents/{file_id}")
async def admin_document(file_id: str, user: dict = Depends(auth.require_roles(*auth.ROLES))):
    doc = await db.documents.find_one({"id": file_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    path = UPLOAD_DIR / doc["stored_name"]
    if not path.exists():
        raise HTTPException(status_code=404, detail="File missing")
    return FileResponse(str(path), media_type=doc.get("content_type"),
                        filename=doc.get("original_name"))


# ----------------------------- Wiring -----------------------------
app.include_router(api)
app.include_router(auth.router)
app.include_router(whatsapp_service.router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def on_startup():
    await auth.seed_admin()
    await db.leads.create_index("id")
    await db.leads.create_index("status")
    logger.info("ChallanSEVA.org API ready")


@app.on_event("shutdown")
async def on_shutdown():
    from database import client
    client.close()
