from __future__ import absolute_import, unicode_literals
import os
from celery import Celery

# Set default Django settings module for 'celery' program.
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'rhinokhata_backend.settings')

app = Celery('rhinokhata_backend')

# Using a string here means the worker doesn't have to serialize
# the configuration object to child processes.
# - namespace='CELERY' means all celery-related configuration keys
#   should have a `CELERY_` prefix.
app.config_from_object('django.conf:settings', namespace='CELERY')

# Load task modules from all registered Django apps.
app.autodiscover_tasks()

# Worker concurrency
app.conf.worker_concurrency = int(os.environ.get('CELERYD_CONCURRENCY', '4'))

# Task time limits
app.conf.task_soft_time_limit = int(os.environ.get('CELERY_TASK_SOFT_TIME_LIMIT', '240'))
app.conf.task_time_limit = int(os.environ.get('CELERY_TASK_TIME_LIMIT', '300'))

# Retry / ack config
app.conf.task_acks_late = True
app.conf.task_reject_on_worker_lost = True

# Result backend
app.conf.result_backend = os.environ.get('RHINOKHATA_REDIS_URL', 'redis://redis:6379/0')

# Queue routing
app.conf.task_default_queue = 'default'
app.conf.task_queues = {
    'default': {
        'exchange': 'default',
        'routing_key': 'default',
    },
    'high_priority': {
        'exchange': 'high_priority',
        'routing_key': 'high_priority',
    },
    'low_priority': {
        'exchange': 'low_priority',
        'routing_key': 'low_priority',
    },
}
app.conf.task_routes = {
    'rhinokhata_backend.tasks.*': {'queue': 'default'},
}


@app.task(bind=True, ignore_result=True)
def debug_task(self):
    print(f'Request: {self.request!r}')
