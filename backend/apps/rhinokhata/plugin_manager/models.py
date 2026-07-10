import enum
from datetime import datetime
from typing import Optional, Any
from pydantic import BaseModel, Field


class PluginStatus(str, enum.Enum):
    DISCOVERED = "discovered"
    INSTALLING = "installing"
    INSTALLED = "installed"
    ENABLING = "enabling"
    ENABLED = "enabled"
    DISABLING = "disabling"
    DISABLED = "disabled"
    UPGRADING = "upgrading"
    UNINSTALLING = "uninstalling"
    ERROR = "error"


class PluginManifest(BaseModel):
    name: str
    version: str
    title: Optional[str] = None
    description: Optional[str] = None
    author: str
    authorEmail: Optional[str] = None
    authorWebsite: Optional[str] = None
    category: str
    icon: Optional[str] = None
    minCoreVersion: Optional[str] = None
    maxCoreVersion: Optional[str] = None
    license: str = "free"
    price: int = 0
    dependencies: list[str] = []
    optionalDependencies: list[str] = []
    conflicts: list[str] = []
    permissions: list[str] = []
    menu: list[dict] = []
    dashboardWidgets: list[dict] = []
    reports: list[dict] = []
    events: dict = {}
    ai: list[dict] = []
    webhooks: list[dict] = []
    settings: list[dict] = []
    cron: list[dict] = []
    assets: dict = {}
    compatibleIndustries: list[str] = []  # Reserved for future use — industry compatibility filtering


class PluginInfo(BaseModel):
    id: str
    name: str
    version: str
    manifest: PluginManifest
    path: str
    status: PluginStatus = PluginStatus.DISCOVERED
    installed_at: Optional[datetime] = None
    enabled_at: Optional[datetime] = None
    dependencies: list[str] = []
    dependents: list[str] = []
    error: Optional[str] = None
    module: Optional[Any] = None  # Imported Python module
