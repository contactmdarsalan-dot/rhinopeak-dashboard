class PluginError(Exception):
    """Base exception for plugin-related errors."""
    def __init__(self, message: str, plugin_id: str = None):
        self.plugin_id = plugin_id
        super().__init__(message)


class PluginNotFoundError(PluginError):
    """Plugin with given ID not found."""
    pass


class PluginDependencyError(PluginError):
    """Missing or incompatible dependency."""
    pass


class PluginCircularDependencyError(PluginError):
    """Circular dependency detected."""
    pass


class PluginVersionError(PluginError):
    """Version incompatibility."""
    pass


class PluginManifestError(PluginError):
    """Invalid manifest."""
    pass


class PluginInstallError(PluginError):
    """Installation failed."""
    pass


class CoreVersionError(PluginError):
    """Plugin requires a different core version."""
    pass
