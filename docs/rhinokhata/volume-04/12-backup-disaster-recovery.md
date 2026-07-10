# Chapter 12: Backup & Disaster Recovery

> **Volume 4:** Database Design & ERD  
> **Chapter:** 12 of 13  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Backup Strategy

| Backup Type | Frequency | Retention | Method | Storage |
|-------------|-----------|-----------|--------|---------|
| **MongoDB Full** | Daily (02:00 UTC) | 30 days | `mongodump --archive --gzip` | S3 (encrypted) |
| **MongoDB Oplog** | Continuous | 24 hours | Debezium CDC → Kafka | Kafka topic |
| **MongoDB Point-in-Time** | Every 5 min | 24 hours | Oplog replay | Oplog tail |
| **Configuration** | On change | Git history | GitOps (ArgoCD) | GitHub |
| **File Storage** | Continuous | 90 days | S3 versioning | S3 |
| **Redis** | Every 6 hours | 7 days | `SAVE` + copy dump.rdb | S3 |

## 2. MongoDB Backup Procedure

### 2.1 Daily Backup Script

```bash
#!/bin/bash
# mongodb-backup.sh — runs as K8s CronJob
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
BACKUP_FILE="mongodb-backup-${TIMESTAMP}.archive.gz"

mongodump \
  --uri="${MONGODB_URI}" \
  --archive="${BACKUP_FILE}" \
  --gzip \
  --numParallelCollections=4

# Encrypt before upload
openssl enc -aes-256-cbc -salt -in "${BACKUP_FILE}" \
  -out "${BACKUP_FILE}.enc" -pass pass:${ENCRYPTION_KEY}

# Upload to S3
aws s3 cp "${BACKUP_FILE}.enc" "s3://rhinokhata-backups/mongodb/${BACKUP_FILE}.enc"

# Upload oplog tail
mongodump --uri="${MONGODB_URI}" \
  --archive="oplog-${TIMESTAMP}.archive.gz" \
  --gzip --oplog
aws s3 cp "oplog-${TIMESTAMP}.archive.gz" \
  "s3://rhinokhata-backups/mongodb/oplog-${TIMESTAMP}.archive.gz"

# Cleanup old backups (retention: 30 days)
aws s3 ls s3://rhinokhata-backups/mongodb/ | while read -r line; do
  if [[ $(date -d "$(echo $line | awk '{print $1}')" +%s) -lt $(date -d '30 days ago' +%s) ]]; then
    aws s3 rm "s3://rhinokhata-backups/mongodb/$(echo $line | awk '{print $4}')"
  fi
done

# Verify backup integrity
mongorestore --archive="${BACKUP_FILE}" --gzip --dry-run
echo "Backup integrity check: $?"
```

### 2.2 Backup Verification

```python
# Weekly verification job
def verify_backup_integrity():
    """Restore latest backup to staging cluster and run health checks."""
    latest = get_latest_backup("mongodb")
    restore_to_staging(latest)
    
    checks = [
        ("collection_count", check_collection_counts()),
        ("document_count", check_document_counts()),
        ("index_validity", check_indexes()),
        ("data_consistency", check_cross_collection_refs()),
    ]
    
    for name, passed in checks:
        log_result(f"Backup verification - {name}: {'PASS' if passed else 'FAIL'}")
```

## 3. Recovery Procedures

### 3.1 Recovery Time Objectives

| Scenario | RTO | RPO | Priority |
|----------|-----|-----|----------|
| Single document restore | 5 min | 0 min (near real-time) | Medium |
| Single collection corruption | 30 min | 5 min | High |
| Single shard failure | <10s | 0 min (auto failover) | Critical |
| Entire cluster failure | 1 hour | 15 min | Critical |
| Accidental workspace deletion | 15 min | Restore from soft-delete | Medium |
| Regional outage | 2 hours | 15 min | Critical |

### 3.2 Single Document Restore

```python
def restore_document(workspace_id, kind, document_id):
    """Restore a single document from oplog."""
    # Find the document state before deletion
    oplog_entries = db.oplog.rs.find({
        "ns": "rhinokhata.records",
        "o._id": document_id,
        "op": "d"  # delete operation
    }).sort({ "$natural": -1 }).limit(1)
    
    if oplog_entries:
        # Extract document state from before-image
        before_image = oplog_entries[0].get("o")
        if before_image:
            # Re-insert the document
            db.records.insert_one(before_image)
            log_audit("document_restored", {
                "workspaceId": workspace_id,
                "kind": kind,
                "documentId": document_id
            })
```

### 3.3 Full Cluster Restore

```
1. Provision new MongoDB cluster (Terraform)
2. Download latest encrypted backup from S3
3. Decrypt: openssl enc -d -aes-256-cbc -in backup.enc -out backup.gz
4. Restore: mongorestore --archive=backup.gz --gzip
5. Apply oplog replay for point-in-time recovery:
   mongorestore --archive=oplog-latest.gz --gzip --oplogReplay
6. Verify data integrity
7. Point application to new cluster (DNS update)
8. Monitor query performance and replication lag
```

### 3.4 Disaster Recovery Runbook

```yaml
# K8s manifest for DR failover
apiVersion: v1
kind: ConfigMap
metadata:
  name: dr-config
data:
  primary_mongo_uri: "mongodb://primary-cluster:27017"
  dr_mongo_uri: "mongodb://dr-cluster:27017"
  failover_trigger: "Primary cluster unreachable > 60s"
  failover_steps: |
    1. Verify DR cluster health (probe)
    2. Promote DR to primary (rs.stepDown() on old if reachable)
    3. Update application ConfigMap with new URI
    4. Roll out application pods (rolling update)
    5. Verify writes succeed on new primary
  failback_steps: |
    1. Once primary cluster is healthy, re-sync from DR
    2. Run data consistency check
    3. Promote original primary
    4. Update ConfigMap back to primary URI
    5. Roll out application pods
```

## 4. Data Retention Policy

| Data Category | Active Retention | Archive After | Permanent Deletion |
|---------------|-----------------|---------------|-------------------|
| Transactional (sales, purchases) | 5 years | 5 years | 10 years |
| Accounting (journal, ledgers) | 10 years | 10 years | 15 years |
| Audit logs | 3 years | 3 years | 5 years |
| User sessions | TTL-driven (15 min) | N/A | After expiry |
| Soft-deleted records | 30 days | 30 days | 90 days |
| Backup files | 30 days | 30 days | 90 days |
| Notifications | 90 days | 90 days | 180 days |
| API keys | Until revoked | N/A | On revocation |
| Workspace data | Until deletion + 30 days | N/A | 90 days post-deletion |

## 5. Monitoring & Alerts

| Metric | Threshold | Alert |
|--------|-----------|-------|
| Oplog window | <6 hours remaining | CRITICAL — oplog too small |
| Replication lag | >10 seconds | WARNING — secondary lagging |
| Backup success | Failed backup | CRITICAL — immediate investigation |
| Disk usage | >80% | WARNING — plan expansion |
| Query latency (p99) | >1 second | WARNING — query optimization needed |
| Connection count | >80% of max | WARNING — connection pool full |
| Index miss ratio | >5% | WARNING — missing index detected |

---

*End of Chapter 12: Backup & Disaster Recovery*
