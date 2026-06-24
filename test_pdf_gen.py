import sys
sys.path.insert(0, '.')
import django
import os
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.development')
os.environ['DJANGO_ALLOW_ASYNC_UNSAFE'] = 'true'
django.setup()

from apps.rhinopeak.services.pdf_generation_service import generate_pdf

html = '<!doctype html><html><head><meta charset=\"utf-8\"><style>body { font-family: Arial, sans-serif; padding: 20px; color: #111; background: #fff; } h1 { font-size: 18px; } table { width: 100%; border-collapse: collapse; } th, td { border: 1px solid #333; padding: 6px; text-align: left; }</style></head><body><h1>Test Invoice</h1><p>Test content</p></body></html>'

try:
    pdf = generate_pdf(html)
    print(f'OK: generated {len(pdf)} bytes')
except Exception as e:
    print(f'ERROR: {e}')
