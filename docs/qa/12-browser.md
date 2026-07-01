# Browser Compatibility Checklist — RhinoKhata Cloud ERP

## Desktop Browsers Test Matrix

| Browser | Versions |
|---------|----------|
| Chrome  | Latest, Previous major |
| Firefox | Latest, Previous major |
| Safari  | Latest, Previous major |
| Edge    | Latest, Previous major |
| Opera   | Latest |

---

## Login & Authentication

### Chrome (Latest)
- [ ] Login flow completes successfully
- [ ] Login flow completes successfully (Previous)
- [ ] Logout clears session and redirects
- [ ] Password reset flow renders correctly
- [ ] Remember-me checkbox persists session
- [ ] Multi-factor authentication page loads
- [ ] Session timeout redirects to login with message

### Firefox (Latest)
- [ ] Login flow completes successfully
- [ ] Login flow completes successfully (Previous)
- [ ] Logout clears session and redirects
- [ ] Password reset flow renders correctly
- [ ] Remember-me checkbox persists session
- [ ] Session timeout redirects to login with message

### Safari (Latest)
- [ ] Login flow completes successfully
- [ ] Login flow completes successfully (Previous)
- [ ] Logout clears session and redirects
- [ ] Password reset flow renders correctly
- [ ] Remember-me checkbox persists session
- [ ] Session timeout redirects to login with message

### Edge (Latest)
- [ ] Login flow completes successfully
- [ ] Login flow completes successfully (Previous)
- [ ] Logout clears session and redirects
- [ ] Password reset flow renders correctly
- [ ] Remember-me checkbox persists session

### Opera (Latest)
- [ ] Login flow completes successfully
- [ ] Logout clears session and redirects

## Dashboard & Data Display

### Chrome (Latest)
- [ ] Dashboard renders all widgets without layout shift
- [ ] Dashboard renders all widgets without layout shift (Previous)
- [ ] Table sorting works on all columns
- [ ] Pagination controls navigate correctly
- [ ] Search/filter returns results in under 2s
- [ ] Chart components render without errors

### Firefox (Latest)
- [ ] Dashboard renders all widgets without layout shift
- [ ] Dashboard renders all widgets without layout shift (Previous)
- [ ] Table sorting works on all columns
- [ ] Pagination controls navigate correctly
- [ ] Chart components render without errors

### Safari (Latest)
- [ ] Dashboard renders all widgets without layout shift
- [ ] Dashboard renders all widgets without layout shift (Previous)
- [ ] Table sorting works on all columns
- [ ] Pagination controls navigate correctly
- [ ] Chart components render without errors

### Edge (Latest + Previous)
- [ ] Dashboard renders all widgets without layout shift
- [ ] Table sorting works on all columns
- [ ] Pagination controls navigate correctly

## Form & Input Interactions

### Chrome (Latest)
- [ ] Form submission (create) creates record successfully
- [ ] Form submission (create) creates record successfully (Previous)
- [ ] Form submission (edit) updates record successfully
- [ ] Form validation errors display correctly
- [ ] Modal dialogs open/close with animation
- [ ] Modal dialogs are scrollable when content overflows
- [ ] Dropdown menus open/close on click
- [ ] Dropdown menus close on outside click
- [ ] Date picker renders and selects dates
- [ ] File upload accepts valid file types
- [ ] File upload rejects invalid file types with message

### Firefox (Latest)
- [ ] Form submission (create) creates record successfully
- [ ] Form submission (create) creates record successfully (Previous)
- [ ] Form submission (edit) updates record successfully
- [ ] Form validation errors display correctly
- [ ] Modal dialogs open/close with animation
- [ ] Dropdown menus open/close on click
- [ ] Date picker renders and selects dates
- [ ] File upload accepts valid file types

### Safari (Latest)
- [ ] Form submission (create) creates record successfully
- [ ] Form submission (create) creates record successfully (Previous)
- [ ] Form submission (edit) updates record successfully
- [ ] Form validation errors display correctly
- [ ] Modal dialogs open/close with animation
- [ ] Dropdown menus open/close on click
- [ ] Date picker renders and selects dates
- [ ] File upload from camera/library (Safari-specific)

### Edge (Latest + Previous)
- [ ] Form submission (create) creates record successfully
- [ ] Form submission (edit) updates record successfully
- [ ] Modal dialogs open/close with animation
- [ ] Dropdown menus open/close on click

## Export & Print

### Chrome (Latest)
- [ ] PDF export generates correct document
- [ ] PDF export generates correct document (Previous)
- [ ] CSV export downloads with correct headers
- [ ] Excel export downloads with correct formatting
- [ ] Print view renders report layout correctly
- [ ] Print view hides navigation/sidebar

### Firefox (Latest)
- [ ] PDF export generates correct document
- [ ] PDF export generates correct document (Previous)
- [ ] CSV/Excel export downloads correctly
- [ ] Print view renders report layout correctly

### Safari (Latest)
- [ ] PDF export generates correct document
- [ ] PDF export generates correct document (Previous)
- [ ] CSV/Excel export downloads correctly
- [ ] Print view renders report layout correctly
- [ ] Safari Print: orientation and paper size respected

### Edge (Latest + Previous)
- [ ] PDF export generates correct document
- [ ] CSV/Excel export downloads correctly
- [ ] Print view renders report layout correctly

## Keyboard & Clipboard

### Chrome (Latest)
- [ ] Keyboard shortcuts (`Ctrl+S`, `Ctrl+Z`, `Escape`, etc.) work
- [ ] Keyboard shortcuts work (Previous)
- [ ] Copy-paste from Excel into table works
- [ ] Tab order follows logical field sequence

### Firefox (Latest)
- [ ] Keyboard shortcuts work
- [ ] Keyboard shortcuts work (Previous)
- [ ] Copy-paste from Excel into table works

### Safari (Latest)
- [ ] Keyboard shortcuts work (Mac: `Cmd+S`, `Cmd+Z`)
- [ ] Keyboard shortcuts work (Previous)
- [ ] Copy-paste from Excel into table works

### Edge (Latest + Previous)
- [ ] Keyboard shortcuts work
- [ ] Copy-paste from Excel into table works

## Session & Storage

### Chrome (Latest)
- [ ] Session persists across page refresh
- [ ] Session persists across page refresh (Previous)
- [ ] Session persists across browser restart (remember-me)
- [ ] Cookies are set with correct `SameSite`/`Secure`/`HttpOnly` flags
- [ ] LocalStorage contains expected keys
- [ ] LocalStorage is cleared on logout

### Firefox (Latest)
- [ ] Session persists across page refresh
- [ ] Session persists across page refresh (Previous)
- [ ] Cookies are set with correct flags
- [ ] LocalStorage contains expected keys

### Safari (Latest)
- [ ] Session persists across page refresh
- [ ] Session persists across page refresh (Previous)
- [ ] Safari ITP (Intelligent Tracking Prevention) does not break sessions
- [ ] LocalStorage is accessible (not blocked by privacy settings)

### Edge (Latest + Previous)
- [ ] Session persists across page refresh
- [ ] Cookies are set with correct flags
- [ ] LocalStorage contains expected keys

## Cross-Browser Visual Consistency

- [ ] Layout renders consistently across all browsers
- [ ] Fonts load correctly (no fallback FOUT/FOUT)
- [ ] Icons display correctly (no missing icon placeholders)
- [ ] Brand colors match hex values across browsers
- [ ] Animations perform smoothly (60fps) in all browsers
- [ ] Scroll behavior matches (smooth vs instant)
- [ ] Input field styling is consistent (border, padding, font)
- [ ] Button hover/active states render correctly
- [ ] Button active states render correctly
- [ ] Error message formatting is consistent
- [ ] Toast/notification animations and positioning match
- [ ] Loading spinners/skeletons animate correctly
- [ ] Tooltips position correctly relative to triggers

## Legacy Browser Support

- [ ] Graceful degradation on IE11 (if supported) — functional but unstyled
- [ ] Graceful degradation on older Chrome/Firefox (2+ versions old)
- [ ] Polyfill bundle loads for missing APIs
- [ ] ES6+ compatibility warning shown on unsupported browsers
- [ ] CSS Grid fallback renders content in single column
- [ ] CSS Custom Properties fallback applied
- [ ] `fetch` API polyfill loaded where needed
- [ ] `IntersectionObserver` polyfill loaded where needed
