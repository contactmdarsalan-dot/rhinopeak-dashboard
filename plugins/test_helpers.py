"""
Plugin Test Helpers
====================
Shared utilities for testing plugins, especially those with dots in their names
(e.g., core.auth, core.users) which can't be imported via standard Python imports.
"""

import importlib.util
import sys
from pathlib import Path


def load_plugin_api(plugin_name: str):
    """
    Load a plugin's api.py module using importlib to handle dots in plugin names.

    This is necessary because plugins like 'core.auth' are stored in directories
    named 'core.auth/' (with a literal dot), which Python's import system
    interprets as package nesting ('core/auth/').

    Args:
        plugin_name: Plugin identifier, e.g. 'core.auth', 'core.users'

    Returns:
        The loaded api module
    """
    safe_name = plugin_name.replace(".", "_") + "_api"
    module_path = Path("plugins") / plugin_name / "api.py"
    if not module_path.exists():
        raise FileNotFoundError(f"Plugin API file not found: {module_path}")

    spec = importlib.util.spec_from_file_location(safe_name, str(module_path))
    if spec is None or spec.loader is None:
        raise ImportError(f"Could not create module spec for {plugin_name}.api")

    module = importlib.util.module_from_spec(spec)
    sys.modules[safe_name] = module
    spec.loader.exec_module(module)
    return module


def load_plugin_module(plugin_name: str, module_name: str = "__init__"):
    """
    Load any plugin module by name.

    Args:
        plugin_name: Plugin identifier, e.g. 'core.auth'
        module_name: Module to load (without .py), e.g. 'signals', 'ai.skills'

    Returns:
        The loaded module
    """
    safe_name = plugin_name.replace(".", "_") + "_" + module_name.replace(".", "_")
    module_relative_path = module_name.replace(".", "/")
    module_path = Path("plugins") / plugin_name / f"{module_relative_path}.py"
    if not module_path.exists():
        raise FileNotFoundError(f"Plugin module not found: {module_path}")

    spec = importlib.util.spec_from_file_location(safe_name, str(module_path))
    if spec is None or spec.loader is None:
        raise ImportError(f"Could not create module spec for {plugin_name}.{module_name}")

    module = importlib.util.module_from_spec(spec)
    sys.modules[safe_name] = module
    spec.loader.exec_module(module)
    return module
