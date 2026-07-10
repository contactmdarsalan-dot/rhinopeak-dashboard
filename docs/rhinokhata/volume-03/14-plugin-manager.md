# Chapter 14: Plugin Manager (Core Platform Component)

## Document Control

| Metadata | Value |
|---|---|
| **Document ID** | RHD-V3-CH14 |
| **Status** | Draft v1.0 |
| **Last Updated** | 2026-07-03 |

---

## 1. Plugin Manager Architecture

The Plugin Manager is the heart of the RhinoKhata platform. It handles discovery, installation, lifecycle management, and registration for all plugins.

```
                     Plugin Manager
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
   Discovery          Installation        Registry
        │                  │                  │
   Scan paths         Download/Extract    In-memory cache
   Parse manifests    Check deps          API lookup
   Validate schema    Run migrations      Permission lookup
```

### Database Collections

| Collection | Purpose |
|---|---|
| `plugin_registry` | All discovered plugins and their status |
| `plugin_migrations` | Migration history per plugin |
| `plugin_settings` | Per-workspace plugin configuration |
| `menu_registry` | Registered menu items |
| `permission_registry` | Registered permissions |
| `widget_registry` | Dashboard widget registrations |
| `api_route_registry` | API route registrations |

---

## 2. Plugin Model

```python
# plugin_manager/models.py
class PluginInfo:
    id: str                    # "inventory"
    name: str                  # "Inventory"
    version: str               # "1.0.0"
    manifest: dict             # Full plugin.json
    path: Path                 # Filesystem path
    status: PluginStatus       # discovered | installed | enabled | disabled
    installed_at: datetime | None
    enabled_at: datetime | None
    dependencies: list[str]
    dependents: list[str]      # Plugins that depend on this one

class PluginStatus(enum.Enum):
    DISCOVERED = "discovered"   # Found on disk, not installed in DB
    INSTALLED = "installed"     # Registered in DB, migrations run
    ENABLED = "enabled"         # Active and available to workspaces
    DISABLED = "disabled"       # Installed but hidden
```

---

## 3. Plugin Manager API

```python
class PluginManager:
    # Discovery
    def discover(self) -> dict[str, PluginInfo]: ...
    def get_plugin(self, plugin_id: str) -> PluginInfo: ...
    def list_plugins(self, status: PluginStatus = None) -> list[PluginInfo]: ...
    
    # Lifecycle
    def install(self, plugin_id: str, source: str = None) -> PluginInfo: ...
    def enable(self, plugin_id: str) -> PluginInfo: ...
    def disable(self, plugin_id: str) -> PluginInfo: ...
    def uninstall(self, plugin_id: str) -> None: ...
    def upgrade(self, plugin_id: str, target_version: str = None) -> PluginInfo: ...
    def rollback(self, plugin_id: str, target_version: str) -> PluginInfo: ...
    
    # Registration
    def register_api_routes(self, plugin: PluginInfo): ...
    def register_permissions(self, plugin: PluginInfo): ...
    def register_menu(self, plugin: PluginInfo): ...
    def register_widgets(self, plugin: PluginInfo): ...
    def register_reports(self, plugin: PluginInfo): ...
    def register_ai_skills(self, plugin: PluginInfo): ...
    
    # Marketplace
    def search_marketplace(self, query: str) -> list: ...
    def download_plugin(self, plugin_id: str, version: str) -> Path: ...
```

---

## 4. Plugin Discovery Flow

```python
def discover(self):
    plugins = {}
    for base_path in PLUGIN_PATHS:
        for manifest_path in base_path.rglob("plugin.json"):
            manifest = json.loads(manifest_path.read_text())
            validate_manifest(manifest)  # JSON Schema validation
            plugin = PluginInfo(
                id=manifest["name"],
                name=manifest.get("title", manifest["name"]),
                version=manifest["version"],
                manifest=manifest,
                path=manifest_path.parent,
                status=PluginStatus.DISCOVERED,
                dependencies=manifest.get("dependencies", []),
            )
            plugins[plugin.id] = plugin
    return plugins
```

---

## 5. Installation Flow

```python
def install(self, plugin_id: str, source: str = None):
    # 1. Download if from marketplace
    if source:
        archive = self.download_plugin(plugin_id, source)
        self.extract_plugin(archive)
    
    # 2. Load manifest
    plugin = self.get_plugin(plugin_id)
    
    # 3. Validate dependencies
    for dep in plugin.dependencies:
        if dep not in self.registry:
            raise DependencyError(f"Missing dependency: {dep}")
        if self.registry[dep].status != PluginStatus.ENABLED:
            raise DependencyError(f"Dependency not enabled: {dep}")
    
    # 4. Check core version compatibility
    check_core_version(plugin.manifest.get("minCoreVersion"))
    
    # 5. Run database migrations
    self.run_migrations(plugin)
    
    # 6. Register plugin resources
    self.register_api_routes(plugin)
    self.register_permissions(plugin)
    self.register_menu(plugin)
    self.register_widgets(plugin)
    self.register_reports(plugin)
    self.register_ai_skills(plugin)
    
    # 7. Call plugin lifecycle hook
    if hasattr(plugin.module, "on_install"):
        plugin.module.on_install()
    
    # 8. Mark as installed + enabled
    plugin.status = PluginStatus.ENABLED
    plugin.installed_at = now()
    plugin.enabled_at = now()
    
    return plugin
```

---

## 6. Registration APIs

### API Route Registration

```python
def register_api_routes(self, plugin: PluginInfo):
    """Registers all API routes defined in plugin's api.py."""
    api_module = import_module(f"{plugin.id}.api")
    routes = getattr(api_module, "routes", [])
    
    for route in routes:
        self.api_registry.register(
            method=route["method"],           # GET, POST, PUT, DELETE
            path=f"/api/{{workspace_id}}/{plugin.id}{route['path']}",
            handler=route["handler"],
            permission=route.get("permission"),
            plugin_id=plugin.id,
        )
```

### Permission Registration

```python
def register_permissions(self, plugin: PluginInfo):
    """Registers all permissions defined in plugin.json."""
    for perm in plugin.manifest.get("permissions", []):
        self.permission_registry.register(
            code=perm,
            plugin_id=plugin.id,
        )
```

### Menu Registration

```python
def register_menu(self, plugin: PluginInfo):
    """Registers sidebar menu items from manifest."""
    for item in plugin.manifest.get("menu", []):
        self.menu_registry.register(
            id=item["id"],
            title=item["title"],
            icon=item.get("icon"),
            path=item["path"],
            parent_id=item.get("parent"),
            permission=item.get("permission"),
            order=item.get("order", 99),
            plugin_id=plugin.id,
        )
```

---

## 7. Plugin States & Transitions

```
                  ┌─────────────┐
                  │ Discovered  │
                  └──────┬──────┘
                         │ install()
                    ┌────▼────┐
                    │Installed│
                    └────┬────┘
                         │ enable()
                    ┌────▼────┐
              ┌─────│ Enabled │─────┐
              │     └─────────┘     │
         disable()               upgrade()
              │                     │
         ┌────▼────┐         ┌─────▼──────┐
         │ Disabled│         │ Upgrading  │
         └────┬────┘         └─────┬──────┘
              │ enable()           │
              │               ┌────▼────┐
              └──────────────>│ Enabled │
                             └─────────┘
                                 │
                            uninstall()
                                 │
                            ┌────▼────┐
                            │ Removed │
                            └─────────┘
```

---

*End of Chapter 14 — Plugin Manager*
