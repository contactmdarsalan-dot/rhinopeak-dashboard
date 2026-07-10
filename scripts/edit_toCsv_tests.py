with open('rhinopeak-dashboard/frontend/src/lib/__tests__/utils.test.ts', 'r', encoding='utf-8') as f:
    content = f.read()

test_marker = '''  it('handles null and undefined values', () => {
    const rows = [{ name: 'Test', value: null, empty: undefined }];
    const csv = toCsv(rows);
    expect(csv).toContain('Test,,');
  });
});'''

new_tests = '''  it('handles null and undefined values', () => {
    const rows = [{ name: 'Test', value: null, empty: undefined }];
    const csv = toCsv(rows);
    expect(csv).toContain('Test,,');
  });

  it('uses custom headers when provided', () => {
    const rows = [
      { name: 'Alice', age: 30 },
      { name: 'Bob', age: 25 },
    ];
    const h = { name: 'Name', age: 'Age (years)' };
    const csv = toCsv(rows, h);
    expect(csv).toContain('Name,Age (years)');
    expect(csv).toContain('Alice,30');
    expect(csv).toContain('Bob,25');
  });

  it('falls back to data keys for unmapped columns', () => {
    const rows = [{ firstName: 'Alice', lastName: 'Smith' }];
    const h = { firstName: 'First Name' };
    const csv = toCsv(rows, h);
    expect(csv).toContain('First Name,lastName');
    expect(csv).toContain('Alice,Smith');
  });
});'''

if test_marker in content:
    content = content.replace(test_marker, new_tests, 1)
    print('Added custom headers tests')
else:
    print('FAILED: end of toCsv tests not found')

with open('rhinopeak-dashboard/frontend/src/lib/__tests__/utils.test.ts', 'w', encoding='utf-8') as f:
    f.write(content)
