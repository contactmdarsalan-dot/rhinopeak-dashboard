"""
Plugin Cron Scheduler — runs scheduled jobs declared in plugin manifests.

Each plugin declares cron jobs in its plugin.json:
    "cron": [
        {"id": "check-low-stock", "schedule": "0 8 * * *", "description": "..."}
    ]

The scheduler reads all enabled plugins' cron declarations and registers
them with APScheduler. Supports both persistent and in-memory schedulers.

Usage:
    from apps.rhinokhata.plugin_manager.cron import get_scheduler

    scheduler = get_scheduler()
    scheduler.start()
"""

import logging
from datetime import datetime
from typing import Any, Callable, Optional

from .registry import registry
from .models import PluginStatus

logger = logging.getLogger("rhinokhata.plugins.cron")


class CronJob:
    """Represents a registered cron job from a plugin."""

    def __init__(self, plugin_id: str, job_id: str, schedule: str,
                 description: str = "", handler: Callable = None):
        self.plugin_id = plugin_id
        self.job_id = f"{plugin_id}.{job_id}"
        self.schedule = schedule
        self.description = description
        self.handler = handler
        self.last_run: Optional[datetime] = None
        self.last_error: Optional[str] = None
        self.run_count: int = 0

    def run(self) -> None:
        self.run_count += 1
        self.last_run = datetime.now()
        if self.handler:
            try:
                self.handler()
            except Exception as e:
                self.last_error = str(e)
                logger.error(f"Cron job {self.job_id} failed: {e}")


class CronScheduler:
    """Manages plugin cron job registration and execution."""

    def __init__(self):
        self._jobs: dict[str, CronJob] = {}
        self._apscheduler = None
        self._running = False

    def register_job(self, plugin_id: str, job_def: dict,
                     handler: Callable = None) -> CronJob:
        job = CronJob(
            plugin_id=plugin_id,
            job_id=job_def.get("id", "unknown"),
            schedule=job_def.get("schedule", "0 0 * * *"),
            description=job_def.get("description", ""),
            handler=handler,
        )
        self._jobs[job.job_id] = job
        self._schedule_with_apscheduler(job)
        return job

    def unregister_job(self, job_id: str) -> None:
        if job_id in self._jobs:
            self._unschedule_with_apscheduler(job_id)
            del self._jobs[job_id]

    def unregister_plugin_jobs(self, plugin_id: str) -> None:
        to_remove = [jid for jid, j in self._jobs.items()
                     if j.plugin_id == plugin_id]
        for jid in to_remove:
            self.unregister_job(jid)

    def get_job(self, job_id: str) -> Optional[CronJob]:
        return self._jobs.get(job_id)

    def list_jobs(self) -> list[CronJob]:
        return list(self._jobs.values())

    def run_job(self, job_id: str) -> None:
        job = self._jobs.get(job_id)
        if job:
            job.run()

    def run_all(self) -> None:
        for job in self._jobs.values():
            job.run()

    def discover_plugin_jobs(self) -> None:
        """Scan all enabled plugins and register their cron jobs."""
        for plugin in registry.list_all():
            if plugin.status != PluginStatus.ENABLED:
                continue
            if not plugin.manifest:
                continue
            for cron_def in plugin.manifest.cron:
                handler = self._resolve_handler(plugin, cron_def.get("id", ""))
                self.register_job(plugin.id, cron_def, handler)

    def _resolve_handler(self, plugin, job_id: str) -> Optional[Callable]:
        """Look for a handler function in the plugin module."""
        if plugin.module and hasattr(plugin.module, "tasks"):
            tasks = plugin.module.tasks
            handler_name = job_id.replace("-", "_")
            return getattr(tasks, handler_name, None)
        return None

    def _schedule_with_apscheduler(self, job: CronJob) -> None:
        if not self._apscheduler:
            return
        try:
            self._apscheduler.add_job(
                func=job.run,
                trigger="cron",
                id=job.job_id,
                replace_existing=True,
                **self._parse_cron(job.schedule),
            )
        except Exception as e:
            logger.warning(f"Could not schedule job {job.job_id}: {e}")

    def _unschedule_with_apscheduler(self, job_id: str) -> None:
        if not self._apscheduler:
            return
        try:
            self._apscheduler.remove_job(job_id)
        except Exception:
            pass

    def _parse_cron(self, expression: str) -> dict:
        """Parse cron expression into APScheduler kwargs."""
        parts = expression.strip().split()
        if len(parts) != 5:
            logger.warning(f"Invalid cron expression: {expression}, using hourly")
            return {"minute": "0"}
        return {
            "minute": parts[0],
            "hour": parts[1],
            "day": parts[2],
            "month": parts[3],
            "day_of_week": parts[4],
        }

    def start(self) -> None:
        if self._running:
            return
        try:
            from apscheduler.schedulers.background import BackgroundScheduler
            self._apscheduler = BackgroundScheduler()
            self._apscheduler.start()
            self._running = True
            self.discover_plugin_jobs()
            logger.info(f"Cron scheduler started with {len(self._jobs)} jobs")
        except ImportError:
            logger.info("APScheduler not installed, cron jobs run manually only")
        except Exception as e:
            logger.error(f"Could not start cron scheduler: {e}")

    def stop(self) -> None:
        self._running = False
        if self._apscheduler:
            try:
                self._apscheduler.shutdown(wait=False)
            except Exception:
                pass


_scheduler_instance = None


def get_scheduler():
    global _scheduler_instance
    if _scheduler_instance is None:
        _scheduler_instance = CronScheduler()
    return _scheduler_instance


def reset_scheduler():
    global _scheduler_instance
    if _scheduler_instance:
        _scheduler_instance.stop()
    _scheduler_instance = None
