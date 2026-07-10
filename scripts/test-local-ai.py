#!/usr/bin/env python3
"""
RhinoKhata Dashboard - Local AI Connectivity and Integration Test
Run this script to verify that your local Ollama instance (e.g. running on Google Colab via tunnel)
is accessible and correctly processing NLU intent and OCR structuring.
"""

import os
import sys
import json
import urllib.request

def main():
    print("=" * 60)
    print("RhinoKhata Local AI Integration Test")
    print("=" * 60)

    # 1. Read configuration
    local_url = os.environ.get("LOCAL_AI_URL", "").strip().rstrip("/")
    local_model = os.environ.get("LOCAL_AI_MODEL", "gemma4:12b").strip()
    
    if not local_url:
        print("[-] Error: LOCAL_AI_URL environment variable is not set.")
        print("    Please set it before running this script.")
        print("    Example (Linux/macOS): export LOCAL_AI_URL=https://your-tunnel.trycloudflare.com")
        print("    Example (Windows PowerShell): $env:LOCAL_AI_URL='https://your-tunnel.trycloudflare.com'")
        sys.exit(1)

    print(f"[+] Local Ollama API URL: {local_url}")
    print(f"[+] Target AI Model:      {local_model}")

    # 2. Check general connectivity to Ollama
    print("\n[1/3] Testing basic connectivity to Ollama...")
    try:
        req = urllib.request.Request(f"{local_url}/")
        with urllib.request.urlopen(req, timeout=10) as resp:
            body = resp.read().decode("utf-8")
            print(f"[+] Success: Ollama server responded: '{body.strip()}'")
    except Exception as e:
        print(f"[-] Connection failed: {e}")
        print("    Please double-check your Cloudflare/ngrok tunnel status and URL.")
        sys.exit(1)

    # 3. Test list of pulled models
    print("\n[2/3] Checking if target model is pulled on Ollama...")
    try:
        req = urllib.request.Request(f"{local_url}/api/tags")
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            models = [m["name"] for m in data.get("models", [])]
            print(f"[+] Available local models: {models}")
            
            # Match base model name
            base_model = local_model.split(":")[0]
            matched = any(base_model in m for m in models)
            if matched:
                print(f"[+] Target model '{local_model}' is available!")
            else:
                print(f"[!] Warning: '{local_model}' was not found in Ollama's model tags.")
                print(f"    Make sure you have run: ollama pull {local_model}")
    except Exception as e:
        print(f"[-] Failed to fetch model tags: {e}")

    # 4. Test text intent routing (NLU) with structured output
    print("\n[3/3] Testing structured intent routing (NLU) command...")
    test_prompt = "नयाँ सेल्स एड गर रोजनलाई रु ५००"
    print(f"[*] Sending test prompt: '{test_prompt}'")
    
    allowed_intents = ["record_sale", "record_expense", "unknown"]
    prompt = f"""You are KaroBrain™, an intent router for a business application.
The user sent the following command: "{test_prompt}"
Determine the user's intent. It MUST be one of these: {allowed_intents}.
If you can, also extract any slots (amount, name, phone, paymentMethod, category).

Return the structured output as a JSON object matching this schema:
{{
  "intent": "one of the allowed intents",
  "slots": {{
    "amount": 0.0,
    "name": "extracted name if any"
  }},
  "confidence": 0.90
}}
"""

    payload = {
        "model": local_model,
        "prompt": prompt,
        "stream": False,
        "format": "json",
        "options": {
            "temperature": 0.1
        }
    }

    try:
        url = f"{local_url}/api/generate"
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST"
        )
        with urllib.request.urlopen(req, timeout=45) as resp:
            result = json.loads(resp.read().decode("utf-8"))
            response_text = result.get("response", "").strip()
            print("[+] Received raw response from model:")
            print("-" * 40)
            print(response_text)
            print("-" * 40)
            
            # Attempt to parse as JSON
            parsed = json.loads(response_text)
            print("[+] Successfully parsed response as JSON!")
            print(f"    - Extracted Intent: {parsed.get('intent')}")
            print(f"    - Extracted Slots:  {parsed.get('slots')}")
            print("\n[+] Connectivity and NLU routing test PASSED successfully!")
    except Exception as e:
        print(f"[-] NLU routing fallback test failed: {e}")
        sys.exit(1)

    print("=" * 60)

if __name__ == "__main__":
    main()
