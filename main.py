"""
CreditCustomerClassifier – FastAPI backend
==========================================
Loads the pre-trained SegmentClassifier PyTorch model and exposes a /predict
endpoint.  Raw feature values sent by the browser are standardised with the
scaler parameters that are either loaded from scaler.pkl (if it exists) or
approximated from sensible dataset statistics.

Run:
    uvicorn main:app --reload
"""

import os
import pickle
from pathlib import Path

import numpy as np
import torch
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from model import SegmentClassifier

# ── Constants ─────────────────────────────────────────────────────────────────
# LabelEncoder.fit_transform sorts labels alphabetically.
# Typical BNPL dataset segments: "High-Risk", "Low-Risk", "Medium-Risk"  OR
# "Low-Risk", "Premium", "Standard"  — adjust these to match YOUR dataset's
# unique customer_segment values sorted alphabetically.
# Example alphabetical order: Low-Risk(0) → Premium(1) → Standard(2)
CLASS_NAMES = ["Low-Risk", "Premium", "Standard"]   # LabelEncoder alphabetical order
CLASS_ICONS = ["✅", "💎", "🏦"]
MODEL_PATH = Path("credit_score_classification_model.pth")
SCALER_PATH = Path("scaler.pkl")

# ── App setup ─────────────────────────────────────────────────────────────────
app = FastAPI(title="Credit Customer Segment Classifier API", version="1.0.0")

# ── Load model ────────────────────────────────────────────────────────────────
model = SegmentClassifier()
try:
    state_dict = torch.load(MODEL_PATH, map_location="cpu", weights_only=True)
    # torch.compile wraps keys with "_orig_mod." prefix – strip if needed
    cleaned = {k.replace("_orig_mod.", ""): v for k, v in state_dict.items()}
    model.load_state_dict(cleaned)
except Exception as exc:
    raise RuntimeError(f"Model yüklenemedi: {exc}") from exc
model.eval()

# ── Load (or approximate) scaler ─────────────────────────────────────────────
if SCALER_PATH.exists():
    with open(SCALER_PATH, "rb") as f:
        scaler = pickle.load(f)
    USE_SKLEARN_SCALER = True
else:
    # Fallback: approximate statistics from typical BNPL dataset ranges
    # Order: age, monthly_income, credit_score, app_usage_frequency, risk_score
    _mean = np.array([35.0, 5000.0, 650.0, 15.0, 50.0])
    _std  = np.array([10.0, 3000.0, 100.0,  8.0, 20.0])
    USE_SKLEARN_SCALER = False


def standardise(values: list[float]) -> np.ndarray:
    """Z-score standardisation matching training preprocessing."""
    arr = np.array(values, dtype=np.float32).reshape(1, -1)
    if USE_SKLEARN_SCALER:
        return scaler.transform(arr).astype(np.float32)
    return ((arr - _mean) / _std).astype(np.float32)


# ── Schemas ───────────────────────────────────────────────────────────────────
class CustomerInput(BaseModel):
    age: float = Field(..., ge=18, le=100, description="Müşteri yaşı")
    monthly_income: float = Field(..., ge=0, description="Aylık gelir (₺ / $)")
    credit_score: float = Field(..., ge=300, le=900, description="Kredi skoru")
    app_usage_frequency: float = Field(..., ge=0, description="Uygulama kullanım sıklığı (gün/ay)")
    risk_score: float = Field(..., ge=0, le=100, description="Risk skoru (0-100)")


class PredictionOutput(BaseModel):
    predicted_class: int
    class_name: str
    class_icon: str
    probabilities: dict[str, float]
    confidence: float


# ── Routes ────────────────────────────────────────────────────────────────────
@app.get("/", include_in_schema=False)
async def serve_frontend():
    return FileResponse("static/index.html")


@app.post("/predict", response_model=PredictionOutput)
async def predict(data: CustomerInput):
    try:
        features = standardise([
            data.age,
            data.monthly_income,
            data.credit_score,
            data.app_usage_frequency,
            data.risk_score,
        ])
        tensor = torch.tensor(features, dtype=torch.float32)

        with torch.inference_mode():
            logits = model(tensor)
            probs = torch.softmax(logits, dim=1).squeeze().tolist()

        predicted_class = int(np.argmax(probs))
        confidence = round(max(probs) * 100, 2)

        return PredictionOutput(
            predicted_class=predicted_class,
            class_name=CLASS_NAMES[predicted_class],
            class_icon=CLASS_ICONS[predicted_class],
            probabilities={CLASS_NAMES[i]: round(probs[i] * 100, 2) for i in range(3)},
            confidence=confidence,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.get("/health")
async def health():
    return {"status": "ok", "model": str(MODEL_PATH), "scaler": "sklearn" if USE_SKLEARN_SCALER else "fallback"}


# ── Static files ──────────────────────────────────────────────────────────────
app.mount("/static", StaticFiles(directory="static"), name="static")
