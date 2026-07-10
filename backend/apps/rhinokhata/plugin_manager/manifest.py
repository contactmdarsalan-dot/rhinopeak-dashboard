import json
import re
from pathlib import Path
from typing import Optional

from .exceptions import PluginManifestError
from .models import PluginManifest


MANIFEST_FILENAME = "plugin.json"

MANIFEST_SCHEMA = {
    "required": ["name", "version", "author", "category", "license"],
    "fields": {
        "name": {"type": str, "pattern": r"^[a-z][a-z0-9_.]*$", "max_length": 50},
        "version": {"type": str, "pattern": r"^\d+\.\d+\.\d+$"},
        "author": {"type": str, "min_length": 1},
        "category": {"type": str, "in": [
            "platform", "sales", "operations", "finance",
            "manufacturing", "quality", "people", "compliance",
            "ai", "utility", "industry"
        ]},
        "license": {"type": str, "in": ["core", "free", "premium", "enterprise", "partner"]},
        "compatibleIndustries": {"type": list, "optional": True},
    }
}

# Valid industry slugs for cross-referencing
VALID_INDUSTRIES = frozenset({
    "retail", "wholesale", "hospitality", "manufacturing",
    "pharmacy", "salon", "workshop", "garage", "coworking", "fitness",
})


def validate_manifest(data: dict) -> None:
    """Validate manifest data against schema rules."""
    errors = []

    # Check required fields
    for field in MANIFEST_SCHEMA["required"]:
        if field not in data:
            errors.append(f"Missing required field: '{field}'")

    # Check field constraints
    for field, rules in MANIFEST_SCHEMA["fields"].items():
        value = data.get(field)
        if value is None:
            continue

        if not isinstance(value, rules["type"]):
            errors.append(f"'{field}' must be of type {rules['type'].__name__}")
            continue

        if "pattern" in rules and not re.match(rules["pattern"], str(value)):
            errors.append(f"'{field}' has invalid format: '{value}'")

        if "max_length" in rules and len(str(value)) > rules["max_length"]:
            errors.append(f"'{field}' exceeds max length of {rules['max_length']}")

        if "in" in rules and value not in rules["in"]:
            allowed = ", ".join(rules["in"])
            errors.append(f"'{field}' must be one of: {allowed}")

    # Check permissions format
    for perm in data.get("permissions", []):
        if not re.match(r"^[a-z_][a-z0-9_]*(\.[a-z_][a-z0-9_]*)+$", perm):
            errors.append(f"Invalid permission format: '{perm}'")

    # Check for duplicate permissions
    perms = data.get("permissions", [])
    if len(perms) != len(set(perms)):
        duplicates = [p for p in perms if perms.count(p) > 1]
        errors.append(f"Duplicate permissions: {set(duplicates)}")

    # Check compatibleIndustries
    compat = data.get("compatibleIndustries", [])
    if compat:
        for ind in compat:
            if ind not in VALID_INDUSTRIES:
                allowed = ", ".join(sorted(VALID_INDUSTRIES))
                errors.append(f"Unknown industry '{ind}' in compatibleIndustries. Must be one of: {allowed}")

    # Check menu items
    menu_ids = [item["id"] for item in data.get("menu", []) if "id" in item]
    if len(menu_ids) != len(set(menu_ids)):
        errors.append("Duplicate menu item IDs detected")

    if errors:
        raise PluginManifestError("; ".join(errors))


def load_manifest(plugin_path: Path) -> PluginManifest:
    """Load and validate a plugin.json manifest from a directory."""
    manifest_path = plugin_path / MANIFEST_FILENAME

    if not manifest_path.exists():
        raise PluginManifestError(
            f"Manifest file '{MANIFEST_FILENAME}' not found in {plugin_path}"
        )

    try:
        data = json.loads(manifest_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        raise PluginManifestError(f"Invalid JSON in manifest: {e}")

    validate_manifest(data)
    return PluginManifest(**data)


def find_manifests(search_paths: list[Path]) -> list[tuple[Path, PluginManifest]]:
    """Find all plugin manifests in the given search paths."""
    results = []
    for base_path in search_paths:
        if not base_path.exists():
            continue
        for manifest_path in base_path.rglob(MANIFEST_FILENAME):
            try:
                manifest = load_manifest(manifest_path.parent)
                results.append((manifest_path.parent, manifest))
            except PluginManifestError as e:
                print(f"Warning: {manifest_path.parent.name}: {e}")
                continue
    return results
