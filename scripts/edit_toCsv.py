with open('rhinopeak-dashboard/frontend/src/lib/utils.ts', 'r', encoding='utf-8') as f:
    content = f.read()

# Modify toCsv to accept optional headers param
old_toCsv = '''export function toCsv<T extends Record<string, unknown>>(rows: T[]): string {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const escape = (value: unknown) => {
    const text = String(value ?? '');
    if (/[",\\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
    return text;
  };

  return [
    headers.join(','),
    ...rows.map((row) => headers.map((header) => escape(row[header])).join(',')),
  ].join('\\n');
}'''

new_toCsv = '''export function toCsv<T extends Record<string, unknown>>(rows: T[], headers?: Record<string, string>): string {
  if (!rows.length) return '';
  const keys = Object.keys(rows[0]);
  const headerNames = headers ? keys.map((key) => headers[key] ?? key) : keys;
  const escape = (value: unknown) => {
    const text = String(value ?? '');
    if (/[",\\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
    return text;
  };

  return [
    headerNames.join(','),
    ...rows.map((row) => keys.map((key) => escape(row[key])).join(',')),
  ].join('\\n');
}'''

if old_toCsv in content:
    content = content.replace(old_toCsv, new_toCsv, 1)
    print('Updated toCsv with optional headers parameter')
else:
    print('FAILED: toCsv pattern not found')
    # Try finding a partial match to debug
    if 'export function toCsv' in content:
        print('  - Found toCsv function but pattern mismatch')
    else:
        print('  - toCsv function not found at all')

# Modify downloadCsv to accept and pass optional headers
old_download = '''export function downloadCsv<T extends Record<string, unknown>>(filename: string, rows: T[]): void {
  downloadTextFile(filename, toCsv(rows), 'text/csv;charset=utf-8');
}'''

new_download = '''export function downloadCsv<T extends Record<string, unknown>>(filename: string, rows: T[], headers?: Record<string, string>): void {
  downloadTextFile(filename, toCsv(rows, headers), 'text/csv;charset=utf-8');
}'''

if old_download in content:
    content = content.replace(old_download, new_download, 1)
    print('Updated downloadCsv to pass headers')
else:
    print('FAILED: downloadCsv pattern not found')

with open('rhinopeak-dashboard/frontend/src/lib/utils.ts', 'w', encoding='utf-8') as f:
    f.write(content)
