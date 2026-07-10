import json
data = json.load(open('eslint_report.json'))
for r in data:
    for m in r['messages']:
        if m['severity'] == 2:
            print(f"{r['filePath']}:{m['line']} {m['ruleId']}")
