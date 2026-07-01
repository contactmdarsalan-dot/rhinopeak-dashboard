import sys

path = sys.argv[1]

with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

changes = 0

# 1. Update canUseProFeature
old = "export function canUseProFeature(plan: PlanType): boolean {\n  return plan === 'pro';\n}"
new = "export function canUseProFeature(plan: PlanType): boolean {\n  return isPaidPlan(plan);\n}"
if old in content:
    content = content.replace(old, new)
    changes += 1
    print("Updated canUseProFeature")

# 2. Add isPaidPlan import
old = "  planLimits,\n  systemWorkspaceRoles,"
new = "  planLimits,\n  isPaidPlan,\n  systemWorkspaceRoles,"
if old in content:
    content = content.replace(old, new)
    changes += 1
    print("Added isPaidPlan import")

# 3. Update sales entry limit check
old = "if (state.plan === 'free' && activeMonthSalesCount(state.sales) >= planLimits.salesEntries) {"
new = "if (!isPaidPlan(state.plan) && activeMonthSalesCount(state.sales) >= planLimits[state.plan].salesEntries) {"
if old in content:
    content = content.replace(old, new)
    changes += 1
    print("Updated sales entry limit check")

# 4. Update customer limit check (new sale)
old = "if (!existingCustomer && state.plan === 'free' && state.customers.length >= planLimits.customerProfiles) {"
new = "if (!existingCustomer && !isPaidPlan(state.plan) && state.customers.length >= planLimits[state.plan].customerProfiles) {"
if old in content:
    content = content.replace(old, new)
    changes += 1
    print("Updated customer limit check (new sale)")

# 5. Update customer limit check (other)
old = "if (state.plan === 'free' && state.customers.length >= planLimits.customerProfiles) {"
new = "if (!isPaidPlan(state.plan) && state.customers.length >= planLimits[state.plan].customerProfiles) {"
if old in content:
    content = content.replace(old, new)
    changes += 1
    print("Updated customer limit check (other)")

# 6. Update product limit check
old = "if (state.plan === 'free' && state.inventory.length >= planLimits.products) {"
new = "if (!isPaidPlan(state.plan) && state.inventory.length >= planLimits[state.plan].products) {"
if old in content:
    content = content.replace(old, new)
    changes += 1
    print("Updated product limit check")

# 7. Update team seat limit check
old = "if (state.plan !== 'pro' && activeSeats >= planLimits.teamSeats) {"
new = "if (!isPaidPlan(state.plan) && activeSeats >= planLimits[state.plan].teamSeats) {"
if old in content:
    content = content.replace(old, new)
    changes += 1
    print("Updated team seat limit check")

# 8. Update multi-business check
old = "if (state.plan !== 'pro') {"
new = "if (!isPaidPlan(state.plan)) {"
if old in content:
    content = content.replace(old, new)
    changes += 1
    print("Updated multi-business check")

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)

print(f"\nTotal changes: {changes}")
