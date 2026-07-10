
const fs = require('fs');
const path = require('path');

const dataSlicePath = path.resolve(__dirname, '..', 'rhinopeak-dashboard', 'frontend', 'src', 'lib', 'store', 'slices', 'dataSlice.ts');

let content = fs.readFileSync(dataSlicePath, 'utf-8');
console.log('File read OK, length:', content.length);

// Check current state
console.log('Has acct-sales-return:', content.includes('acct-sales-return'));
console.log('Has journalFromCreditExpense:', content.includes('journalFromCreditExpense'));
