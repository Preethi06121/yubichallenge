from __future__ import annotations

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

from .finance.bond import DAY_COUNTS, FREQUENCIES
from .ml.data import RATINGS, SECTORS


class RegisterIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    name: str = Field(min_length=1, max_length=80)
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)


class LoginIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class ProfileUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    name: str = Field(min_length=1, max_length=80)


class AdminUserUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    is_active: bool | None = None
    role: Literal["user", "admin"] | None = None


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: str
    role: str
    is_active: bool
    is_verified: bool
    created_at: datetime


class BondIn(BaseModel):
    """Prices are % of face value; rates/yields are in percent (7.5 = 7.5%)."""
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    bond_id: str = Field(pattern=r"^[A-Za-z0-9._-]{1,40}$")
    face_value: float = Field(100.0, gt=0, le=1e10)
    coupon_rate: float = Field(ge=0, le=30)
    issue_date: date
    maturity_date: date
    valuation_date: date
    coupon_frequency: int = 2
    day_count: Literal[DAY_COUNTS] = "ACT/ACT"
    credit_rating: Literal[tuple(RATINGS)]
    sector: Literal[tuple(SECTORS)]
    currency: Literal["INR", "USD", "EUR"] = "INR"
    last_traded_price: float = Field(gt=0, le=300)
    last_trade_date: date
    liquidity_score: float = Field(ge=0, le=1)
    benchmark_yield: float = Field(ge=-1, le=30)
    market_volatility: float | None = Field(None, ge=0, le=100)

    @field_validator("coupon_frequency")
    @classmethod
    def _freq(cls, v):
        if v not in FREQUENCIES:
            raise ValueError(f"must be one of {FREQUENCIES}")
        return v

    @model_validator(mode="after")
    def _dates(self):
        if not (self.issue_date <= self.valuation_date < self.maturity_date):
            raise ValueError("require issue_date <= valuation_date < maturity_date")
        if self.last_trade_date > self.valuation_date:
            raise ValueError("last_trade_date cannot be after valuation_date")
        return self
