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

> Widgets match the bundled template unless you published a custom copy. See [Layer Dashboard Templates](../customization/layer-templates.md).

## Service list

Three columns (default sort **Running Workflows**). Values use the bundled service meters (`meter_dolphinscheduler_*`) at cluster scope.

- **Running Workflows** — `aggregate_labels(meter_dolphinscheduler_workflow_instance_running, sum)`
- **Prepared Tasks** — `aggregate_labels(meter_dolphinscheduler_task_prepared, sum)`
- **Active Worker Tasks** — `aggregate_labels(meter_dolphinscheduler_worker_active_execute_thread, sum)`

## Service dashboard

Four line charts on service meters. Rate panels use the widget **`unit`: `/min`** (header and Y-axis), not in titles or multi-series legend labels — same as the Airflow layer (no `expressionAxes` / `expressionUnits`).

- Task success / fail / timeout per minute
- Workflow success / fail per minute (cluster totals can under-count after a workflow definition is deleted)
- Task dispatch / failure / error per minute — **hidden** when `meter_dolphinscheduler_task_dispatch_count` has no data (stock 3.2.2 often never increments)
- Commands created / workflow submit per minute (submit from `workflow.instance.count` `state=submit`)

## Instance dashboard

Widgets use **`visibleWhen`** on a backing meter so Master / Worker / API / Alert hosts only show relevant charts.

**Master** — Master Overload; Commands Consumed; Failover Checks; RPC Exceptions (optional — not emitted on stock 3.2.2). All four are `/min` rate panels.

**Worker** — derived **tasks** (queue + active threads), queue, active threads; **Worker CPU / JVM Memory** (`unit` `%`) and **Worker Free Memory** (`GB`, `/100` on the available series); full submit queue /min (overload line may stay flat when `worker_overload` never increments).

**API** — API Requests / Responses (`/min`); response series uses `aggregate_labels(api_response_count, sum)`.

**Alert** — **Alert Pending** (count) and **Alert Sends** (`/min`; visible when `alert_pending` exists); send rate when `alert_send_count` increments.

## Requirements

OAP must expose `meter_dolphinscheduler_*` and `meter_dolphinscheduler_instance_*`. Collector, MAL, and 3.2.2 caveats are documented in SkyWalking OAP at `docs/en/setup/backend/backend-dolphinscheduler-monitoring.md` (published on [skywalking.apache.org](https://skywalking.apache.org/) after release).