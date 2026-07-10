"""
KaroBrain - Tool Calling Engine
=================================
Native function-calling layer powered by gemma4:12b via Ollama.
"""

from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
from typing import Any

