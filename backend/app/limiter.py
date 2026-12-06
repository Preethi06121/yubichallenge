from slowapi import Limiter
from slowapi.util import get_remote_address

from .config import RATE_LIMIT_ENABLED

# In-memory store: fine for one instance. Use Redis (storage_uri) when scaling out.
limiter = Limiter(key_func=get_remote_address, enabled=RATE_LIMIT_ENABLED)
