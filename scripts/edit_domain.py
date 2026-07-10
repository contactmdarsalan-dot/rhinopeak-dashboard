with open('rhinopeak-dashboard/frontend/src/lib/domain.ts', 'r', encoding='utf-8') as f:
    content = f.read()

old = """  referenceId?: string;
  supplier?: string;
}"""
new = """  referenceId?: string;
  supplier?: string;
  costPerUnit?: number;
}"""

if old in content:
    content = content.replace(old, new, 1)
    print('Added costPerUnit to InventoryMovement in domain.ts')
else:
    print('FAILED: Could not find target in domain.ts')

with open('rhinopeak-dashboard/frontend/src/lib/domain.ts', 'w', encoding='utf-8') as f:
    f.write(content)
