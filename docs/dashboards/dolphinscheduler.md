<!--
Licensed to the Apache Software Foundation (ASF) under one or more
contributor license agreements.  See the NOTICE file distributed with
this work for additional information regarding copyright ownership.
The ASF licenses this file to You under the Apache License, Version 2.0
(the "License"); you may not use this file except in compliance with
the License.  You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
-->
# DolphinScheduler

**DOLPHINSCHEDULER** monitors [Apache DolphinScheduler](https://dolphinscheduler.apache.org/) via OAP meters (Prometheus → OpenTelemetry Collector → OTLP). Sidebar: **Workflow Scheduler → DolphinScheduler** — services are clusters, instances are **Components** (Master / Worker / API / Alert). Service and Instance scopes only.

Bundled template: `apps/bff/src/bundled_templates/layers/dolphinscheduler.json`. Layer **docs ↗** opens the OAP backend setup guide via `documentLink` in that JSON (same `skywalking.apache.org` pattern as the Airflow layer). Wire-up and scrape configuration are in the OAP tree: `docs/en/setup/backend/backend-dolphinscheduler-monitoring.md`.

> Custom templates published to OAP replace the bundled copy at runtime. See [Layer Dashboard Templates](../customization/layer-templates.md).

## Service list

Three columns (default sort **Running Workflows**). Cluster totals use `aggregate_labels(..., sum)` because service meters keep a per-scrape `host_name` label.

- **Running Workflows** — `aggregate_labels(meter_dolphinscheduler_workflow_instance_running, sum)`
- **Prepared Tasks** — `aggregate_labels(meter_dolphinscheduler_task_prepared, sum)`
- **Active Worker Tasks** — `aggregate_labels(meter_dolphinscheduler_worker_active_execute_thread, sum)`

## Service dashboard

Three line widgets (`dashboards.service`), all **without** `visibleWhen` — same as the Airflow service dashboard. Rates use template `unit: "/min"` on the **card header (top-right)** only. OAP still exposes `meter_dolphinscheduler_task_dispatch_*` for MQE; there is **no** bundled service chart for dispatch (3.2.2 counters often never increment).

| Widget `id` | MQE (cluster `sum`) | Gate |
|-------------|------------------------|------|
| `task_outcomes` | `aggregate_labels(meter_dolphinscheduler_task_{success,fail,timeout}_count, sum)` | — |
| `workflow_outcomes` | `aggregate_labels(meter_dolphinscheduler_workflow_{success,fail}_count, sum)` | — |
| `commands_submit` | `aggregate_labels(meter_dolphinscheduler_workflow_{create_command,instance_submit}_count, sum)` | — |

Submit series: production and OTLP mock/e2e use `ds_workflow_instance_count_total{state="submit"}` only (no separate upstream submit counter on 3.2.2).

## Instance dashboard

Eleven leaf widgets (`dashboards.instance`). Each group is shown on hosts where the **gate meter** returns samples (`exists`). Widgets with no `unit` are **counts** (not `/min`).

| Role | Widget `id` | `unit` | Gate expression |
|------|-------------|--------|-----------------|
| Master | `master_overload` | /min | `meter_dolphinscheduler_instance_master_overload_count` |
| Master | `master_consume` | /min | `meter_dolphinscheduler_instance_master_consume_command_count` |
| Master | `master_failover_count` | /min | `meter_dolphinscheduler_instance_master_scheduler_failover_check_count` |
| Master | `rpc_exceptions` | /min | `meter_dolphinscheduler_instance_rpc_client_sync_request_exception_count` (usually **no samples** on stock 3.2.2 → hidden) |
| Worker | `worker_load` | — | `meter_dolphinscheduler_instance_worker_execute_queue_size` |
| Worker | `worker_utilization` | % | `meter_dolphinscheduler_instance_worker_cpu_usage` |
| Worker | `worker_free_memory` | GiB | `meter_dolphinscheduler_instance_worker_memory_available` |
| Worker | `worker_pressure` | /min | `meter_dolphinscheduler_instance_worker_full_submit_queue_count` |
| API | `api_traffic` | /min | `meter_dolphinscheduler_instance_api_request_count` |
| Alert | `alert_pending` | — | `meter_dolphinscheduler_instance_alert_pending` |
| Alert | `alert_sends` | /min | `meter_dolphinscheduler_instance_alert_send_count` |

**Worker tasks** line uses derived `meter_dolphinscheduler_instance_worker_task` (queue + active threads), not upstream `ds_worker_task` (not registered on 3.2.2).

**Worker Free Memory** — `meter_dolphinscheduler_instance_worker_memory_available/100` (MAL stores GiB ×100).

**API / Alert** — `aggregate_labels(meter_dolphinscheduler_instance_api_response_count, sum)` and `aggregate_labels(meter_dolphinscheduler_instance_alert_send_count, sum)` for tagged counters.

## Infrastructure 3D map

Bundled `infra-3d/config.json` uses `latest(aggregate_labels(meter_dolphinscheduler_workflow_instance_running, sum))` so multi-host clusters do not pick an arbitrary host series.

## Requirements

OAP must expose the **29** `meter_dolphinscheduler_*` / `meter_dolphinscheduler_instance_*` names from `otel-rules/dolphinscheduler/` (13 service + 16 instance rules). Enable `dolphinscheduler/*` in `SW_OTEL_RECEIVER_ENABLED_OTEL_METRICS_RULES` and scrape with `job_name=dolphinscheduler-monitoring`.