"""Challan lookup abstraction.

Designed so a real authorized / official e-challan data source or an authorized
third-party API can be connected later via env vars (CHALLAN_API_URL, CHALLAN_API_KEY).
We never scrape or bypass government systems. When no API is configured we either
return a clearly-marked DEMO record (only for explicit sample inputs) or an
"unavailable" response that routes the user to human support.
"""
import os
import httpx

# Clearly-marked sample/demo records. is_demo=True is surfaced in the UI.
_DEMO_RECORDS = {
    "OD02AB1234": [
        {
            "challan_number": "OD024120001234",
            "vehicle_number": "OD02AB1234",
            "date_time": "2026-05-12T10:24:00",
            "location": "KIIT Square, Bhubaneswar, Odisha",
            "violation": "Jumping Red Light",
            "section": "Sec 119 / 177 MV Act",
            "amount": 1000,
            "status": "pending",
            "is_demo": True,
        }
    ],
    "MH02CD5678": [
        {
            "challan_number": "MH024120005678",
            "vehicle_number": "MH02CD5678",
            "date_time": "2026-04-28T18:05:00",
            "location": "Bandra Linking Road, Mumbai, Maharashtra",
            "violation": "Over Speeding",
            "section": "Sec 183(1) MV Act",
            "amount": 2000,
            "status": "under_process",
            "is_demo": True,
        },
        {
            "challan_number": "MH024120005679",
            "vehicle_number": "MH02CD5678",
            "date_time": "2026-03-02T09:12:00",
            "location": "Western Express Highway, Mumbai",
            "violation": "No Parking",
            "section": "Sec 177 MV Act",
            "amount": 500,
            "status": "paid",
            "is_demo": True,
        },
    ],
}

UNAVAILABLE_MESSAGE = (
    "Live challan checking is currently being connected to an authorized data "
    "source. Please contact our support team on WhatsApp and our team will "
    "assist you with your challan details."
)


def is_configured() -> bool:
    return bool(os.environ.get("CHALLAN_API_URL") and os.environ.get("CHALLAN_API_KEY"))


async def lookup(search_type: str, query: str) -> dict:
    """Return challan records.

    Modes:
      - live:        real authorized API configured (CHALLAN_API_URL set)
      - demo:        clearly-marked sample data for known demo inputs
      - unavailable: no API + not a demo input -> route to support
    """
    normalized = (query or "").replace(" ", "").replace("-", "").upper()

    if is_configured():
        try:
            async with httpx.AsyncClient(timeout=15) as cx:
                resp = await cx.post(
                    os.environ["CHALLAN_API_URL"],
                    headers={"Authorization": f"Bearer {os.environ['CHALLAN_API_KEY']}"},
                    json={"type": search_type, "query": normalized},
                )
                resp.raise_for_status()
                data = resp.json()
            return {"mode": "live", "records": data.get("records", []), "message": None}
        except Exception:
            return {"mode": "unavailable", "records": [], "message": UNAVAILABLE_MESSAGE}

    if search_type == "vehicle" and normalized in _DEMO_RECORDS:
        return {"mode": "demo", "records": _DEMO_RECORDS[normalized], "message": None}

    return {"mode": "unavailable", "records": [], "message": UNAVAILABLE_MESSAGE}
