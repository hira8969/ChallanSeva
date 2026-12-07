"""Razorpay payment abstraction.

Real keys (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are read from env and never
exposed to the frontend (only the public key_id is shared via /api/config).
When keys are absent the service runs in DEMO mode so the full flow
(service selection -> order -> checkout -> verification -> receipt) can be
exercised. Professional/service fees are always kept separate from any
government challan amount.
"""
import os
import hmac
import hashlib
import uuid

import httpx


def is_configured() -> bool:
    return bool(os.environ.get("RAZORPAY_KEY_ID") and os.environ.get("RAZORPAY_KEY_SECRET"))


async def create_order(amount_inr: int, receipt: str) -> dict:
    amount_paise = amount_inr * 100
    if not is_configured():
        return {
            "mode": "demo",
            "order_id": f"order_demo_{uuid.uuid4().hex[:16]}",
            "amount": amount_paise,
            "currency": "INR",
            "key_id": "demo",
            "receipt": receipt,
        }
    auth = (os.environ["RAZORPAY_KEY_ID"], os.environ["RAZORPAY_KEY_SECRET"])
    async with httpx.AsyncClient(timeout=20, auth=auth) as cx:
        resp = await cx.post(
            "https://api.razorpay.com/v1/orders",
            json={"amount": amount_paise, "currency": "INR", "receipt": receipt},
        )
        resp.raise_for_status()
        data = resp.json()
    return {
        "mode": "live",
        "order_id": data["id"],
        "amount": data["amount"],
        "currency": data["currency"],
        "key_id": os.environ["RAZORPAY_KEY_ID"],
        "receipt": receipt,
    }


def verify_signature(order_id: str, payment_id: str, signature: str) -> bool:
    if not is_configured():
        # demo mode: accept demo payments
        return order_id.startswith("order_demo_")
    secret = os.environ["RAZORPAY_KEY_SECRET"].encode()
    expected = hmac.new(secret, f"{order_id}|{payment_id}".encode(), hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)
