"""
core.reports — Data Models
============================
ReportDefinition:   A report definition with parameters
ScheduledReport:    Scheduled report configuration
ReportExport:       Generated report export record
"""

from typing import Optional

from apps.rhinokhata.plugin_manager.sdk import Field, Model


class ReportDefinition(Model):
    """A report definition with parameters and templates."""

    __collection__ = "report_definitions"
    __search_fields__ = ["name", "category"]

    name: str = Field(str, required=True)
    description: str = Field(str, default="")
    category: str = Field(str, default="general")  # financial, inventory, sales, hr, custom
    report_type: str = Field(str, default="tabular")  # tabular, chart, summary, custom
    parameters: list = Field(list, default=[])
    allowed_formats: list = Field(list, default=["pdf", "csv", "xlsx"])
    query_template: str = Field(str, default="")
    is_system_report: bool = Field(bool, default=False)
    is_active: bool = Field(bool, default=True)
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


class ScheduledReport(Model):
    """A scheduled report with cron expression and recipients."""

    __collection__ = "report_scheduled"

    report_id: str = Field(str, required=True)
    report_name: str = Field(str, default="")
    cron_expression: str = Field(str, default="0 8 * * 1")  # Every Monday 8 AM
    format: str = Field(str, default="pdf")
    parameters: dict = Field(dict, default={})
    recipients: list = Field(list, default=[])
    is_active: bool = Field(bool, default=True)
    last_run_at: Optional[str] = Field(default=None)
    next_run_at: Optional[str] = Field(default=None)
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
    updated_at: str = Field(str, auto_now=True)


class ReportExport(Model):
    """A generated report export record."""

    __collection__ = "report_exports"
    __search_fields__ = ["report_name", "format"]

    report_id: str = Field(str, default="")
    report_name: str = Field(str, default="")
    format: str = Field(str, default="pdf")
    file_url: str = Field(str, default="")
    file_size_bytes: int = Field(int, default=0)
    row_count: int = Field(int, default=0)
    parameters: dict = Field(dict, default={})
    status: str = Field(str, default="completed")  # pending, processing, completed, failed
    error_message: str = Field(str, default="")
    generated_by: str = Field(str, default="")
    workspace_id: str = Field(str, required=True)
    created_at: str = Field(str, auto_now_add=True)
