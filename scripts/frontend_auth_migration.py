#!/usr/bin/env python3
"""
frontend_auth_migration.py

Migrates the RhinoKhata frontend from localStorage-based token management
to HttpOnly-cookie-based authentication.
"""

import os
import re

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, '..', 'frontend'))

API_TS         = os.path.join(PROJECT_ROOT, 'src', 'lib', 'api.ts')
AUTH_SLICE_TS  = os.path.join(PROJECT_ROOT, 'src', 'lib', 'store', 'slices', 'authSlice.ts')
STORE_INDEX_TS = os.path.join(PROJECT_ROOT, 'src', 'lib', 'store', 'index.ts')


def read_file(path):
    with open(path, 'r', encoding='utf-8') as f:
        return f.read()


def write_file(path, content):
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)


def migrate_api_ts():
    src = read_file(API_TS)

    # -- a) persistedAccessToken() -> return null --
    old_pat = r'function persistedAccessToken\(\) \{[^}]+\}'
    if not re.search(old_pat, src):
        raise RuntimeError('could not find persistedAccessToken() body')
    src = re.sub(old_pat, 'function persistedAccessToken() {\n  return null;\n}', src, count=1)
    print('  [api.ts] persistedAccessToken() -> returns null')

    # -- b) request<T>() - remove accessToken/Authorization, add credentials --
    old_block = (
        '  const accessToken = persistedAccessToken();\n'
        '  const headers = new Headers(options.headers);\n'
        "  headers.set('Content-Type', 'application/json');\n"
        "  if (accessToken && !headers.has('Authorization')) {\n"
        "    headers.set('Authorization', `Bearer ${accessToken}`);\n"
        '  }'
    )
    if old_block not in src:
        raise RuntimeError('request<T> accessToken/Authorization block not found')
    new_block = (
        '  const headers = new Headers(options.headers);\n'
        "  headers.set('Content-Type', 'application/json');"
    )
    src = src.replace(old_block, new_block, 1)
    print('  [api.ts] request<T>() - removed accessToken/Authorization block')

    old_fetch = (
        '  const response = await fetch(apiUrl(path), {\n'
        '    ...options,\n'
        "    cache: 'no-store',\n"
        '    headers,\n'
        '  })'
    )
    new_fetch = (
        '  const response = await fetch(apiUrl(path), {\n'
        '    ...options,\n'
        "    cache: 'no-store',\n"
        "    credentials: 'include',\n"
        '    headers,\n'
        '  })'
    )
    if old_fetch not in src:
        raise RuntimeError('request<T> fetch block not found')
    src = src.replace(old_fetch, new_fetch, 1)
    print("  [api.ts] request<T>() - added credentials: 'include'")

    # -- c) publicRequest<T>() - add credentials --
    pub_pat = (
        r'(async function publicRequest<T>.*?)'
        r'(const response = await fetch\(apiUrl\(path\), \{\s*'
        r'\.\.\.options,\s*'
        r"cache: 'no-store',\s*"
        r'headers,\s*'
        r'\}\))'
    )
    repl = (
        r'\1const response = await fetch(apiUrl(path), {\n'
        r'    ...options,\n'
        r"    cache: 'no-store',\n"
        r"    credentials: 'include',\n"
        r'    headers,\n'
        r'  })'
    )
    if not re.search(pub_pat, src, re.DOTALL):
        raise RuntimeError('publicRequest<T> fetch block not found')
    src = re.sub(pub_pat, repl, src, count=1, flags=re.DOTALL)
    print("  [api.ts] publicRequest<T>() - added credentials: 'include'")

    # -- d) platformRequest<T>() - add credentials --
    plat_pat = (
        r'(async function platformRequest<T>.*?)'
        r'(const response = await fetch\(apiUrl\(path\), \{\s*'
        r'\.\.\.options,\s*'
        r"cache: 'no-store',\s*"
        r'headers,\s*'
        r'\}\))'
    )
    if not re.search(plat_pat, src, re.DOTALL):
        raise RuntimeError('platformRequest<T> fetch block not found')
    src = re.sub(plat_pat, repl, src, count=1, flags=re.DOTALL)
    print("  [api.ts] platformRequest<T>() - added credentials: 'include'")

    # -- e) _doRefresh() - remove _storeGetState/refreshToken, add credentials --
    old_do = (
        "async function _doRefresh(): Promise<boolean> {\n"
        "  try {\n"
        "    const state = _storeGetState?.();\n"
        "    const refreshToken = state?.session?.refreshToken;\n"
        "    if (!refreshToken) return false;\n"
        "\n"
        "    const res = await fetch(apiUrl('/auth/refresh'), {\n"
        "      method: 'POST',\n"
        "      headers: { 'Content-Type': 'application/json' },\n"
        "      body: JSON.stringify({ refreshToken }),\n"
        "    });"
    )
    new_do = (
        "async function _doRefresh(): Promise<boolean> {\n"
        "  try {\n"
        "    const res = await fetch(apiUrl('/auth/refresh'), {\n"
        "      method: 'POST',\n"
        "      credentials: 'include',\n"
        "      headers: { 'Content-Type': 'application/json' },\n"
        "    });"
    )
    if old_do not in src:
        raise RuntimeError('_doRefresh() old body not found')
    src = src.replace(old_do, new_do, 1)
    print("  [api.ts] _doRefresh() - removed refreshToken read, added credentials: 'include'")

    # -- f) _doPlatformRefresh - no fetch call --
    print('  [api.ts] _doPlatformRefresh - no fetch call; left unchanged')

    write_file(API_TS, src)
    print('  [api.ts] - Written')


def migrate_auth_slice_ts():
    src = read_file(AUTH_SLICE_TS)

    # -- a) Remove UserSession interface --
    old_us = (
        'export interface UserSession {\n'
        '  accessToken: string;\n'
        '  refreshToken: string;\n'
        '  expiresAt: string;\n'
        '}\n'
        '\n'
    )
    if old_us not in src:
        raise RuntimeError('UserSession interface not found')
    src = src.replace(old_us, '', 1)
    print('  [authSlice.ts] Removed UserSession interface')

    # -- b) Remove session from AuthSlice interface --
    src = src.replace('  session: UserSession | null;\n', '')
    print('  [authSlice.ts] Removed session from AuthSlice interface')

    # -- c) Update completeAuth signature --
    src = src.replace(
        '  completeAuth: (user: CurrentUser, session: UserSession, bootstrap: BackendBootstrap, notice?: string) => void;',
        '  completeAuth: (user: CurrentUser, bootstrap: BackendBootstrap, notice?: string) => void;',
    )
    print('  [authSlice.ts] Updated completeAuth signature')

    # -- d) Remove session: null from initial state --
    src = src.replace('  session: null,\n\n', '\n')
    print('  [authSlice.ts] Removed session: null from initial state')

    # -- e) Update completeAuth implementation --
    src = src.replace(
        '  completeAuth: (user, session, bootstrap, notice) => {',
        '  completeAuth: (user, bootstrap, notice) => {',
    )
    src = src.replace('      session,', '')
    print('  [authSlice.ts] Updated completeAuth implementation')

    # -- f) Remove session + localStorage.removeItem from logout --
    old_logout = (
        "      session: null,\n"
        "    });\n"
        "\n"
        "    if (typeof window !== 'undefined') {\n"
        "      // Clear the persist storage so a subsequent page load doesn't rehydrate stale state\n"
        "      localStorage.removeItem('rhinokhata-saas-state-v2');\n"
        "    }"
    )
    src = src.replace(old_logout, '\n    });')
    print('  [authSlice.ts] Removed session + localStorage.removeItem from logout')

    # -- g) Remove session: null from deleteAccount --
    src = src.replace(
        "      session: null,\n"
        "      lastNotice: 'Workspace data cleared.',",
        "      lastNotice: 'Workspace data cleared.',",
    )
    print('  [authSlice.ts] Removed session: null from deleteAccount')

    # -- h) Clean up extra blank lines --
    src = re.sub(r'\n{3,}', '\n\n', src)

    write_file(AUTH_SLICE_TS, src)
    print('  [authSlice.ts] - Written')


def migrate_store_index_ts():
    src = read_file(STORE_INDEX_TS)

    # -- a) Remove session from partialize --
    src = src.replace('        session: state.session,\n', '')
    print('  [store/index.ts] Removed session from partialize')

    # -- b) Remove UserSession from import --
    src = src.replace(
        '  type CurrentUser,\n'
        '  type UserSession,\n'
        "} from './slices/authSlice';",
        '  type CurrentUser,\n'
        "} from './slices/authSlice';",
    )
    print('  [store/index.ts] Removed UserSession from import')

    # -- c) Remove UserSession from re-exports --
    src = src.replace(
        '  type CurrentUser,\n'
        '  type UserSession,\n'
        '  type AppSettings,',
        '  type CurrentUser,\n'
        '  type AppSettings,',
    )
    print('  [store/index.ts] Removed UserSession from re-exports')

    # -- d) Clean up extra blank lines --
    src = re.sub(r'\n{3,}', '\n\n', src)

    write_file(STORE_INDEX_TS, src)
    print('  [store/index.ts] - Written')


def main():
    print('=' * 60)
    print('  Frontend Auth Migration Script')
    print('=' * 60)
    print()
    print('Step 1/3 - api.ts')
    migrate_api_ts()
    print()
    print('Step 2/3 - authSlice.ts')
    migrate_auth_slice_ts()
    print()
    print('Step 3/3 - store/index.ts')
    migrate_store_index_ts()
    print()
    print('-' * 60)
    print('  All migrations complete!')
    print('-' * 60)


if __name__ == '__main__':
    main()

