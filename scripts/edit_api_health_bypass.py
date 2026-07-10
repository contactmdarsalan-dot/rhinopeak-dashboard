with open('rhinopeak-dashboard/backend/apps/rhinopeak/controllers/api.py', 'r', encoding='utf-8') as f:
    content = f.read()

# Find the section starting with the platform routes block that ends with "else: # Authenticated user routes"
# We want to change the structure from:
#   if segments[:1] == ["platform"]:
#     ...
#   else:
#     # Authenticated user routes
# to:
#   if segments and segments[0] in ("health", "metrics"):
#     result = dispatch_segments(request, body, None, None, segments)
#   elif segments[:1] == ["platform"]:
#     ...
#   else:
#     # Authenticated user routes

# The second "if segments[:1] == [\"platform\"]:" is what we need to change
# Let's find both occurrences

old_else_block = '''        else:
            # Authenticated user routes
            token = bearer_token(request, required=True)
            user = authenticate_access_token(token)'''

# Find the second "if segments[:1] == [\"platform\"]:" 
# The first one has "and method != \"GET\"" and the second doesn't
old_platform_if = '''        if segments[:1] == ["platform"]:
            segs = segments[1:] if segments[0] == "platform" else segments'''

new_health_and_platform = '''        if segments and segments[0] in ("health", "metrics"):
            result = dispatch_segments(request, body, None, None, segments)
        elif segments[:1] == ["platform"]:
            segs = segments[1:] if segments[0] == "platform" else segments'''

if old_platform_if in content:
    content = content.replace(old_platform_if, new_health_and_platform, 1)
    print('Added health/metrics bypass before platform routes')
else:
    print('FAILED: Could not find the second platform if block')
    # Debug: find the first and second occurrences
    idx1 = content.find('if segments[:1] == ["platform"]')
    idx2 = content.find('if segments[:1] == ["platform"]', idx1 + 1)
    print(f'  First occurrence at index: {idx1}')
    print(f'  Second occurrence at index: {idx2}')
    print(f'  Text around second: {content[idx2:idx2+120]}')

with open('rhinopeak-dashboard/backend/apps/rhinopeak/controllers/api.py', 'w', encoding='utf-8') as f:
    f.write(content)
