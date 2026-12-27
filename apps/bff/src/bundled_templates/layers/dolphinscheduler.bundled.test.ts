/*
 * Licensed to the Apache Software Foundation (ASF) under one or more
 * contributor license agreements.  See the NOTICE file distributed with
 * this work for additional information regarding copyright ownership.
 * The ASF licenses this file to You under the Apache License, Version 2.0
 * (the "License"); you may not use this file except in compliance with
 * the License.  You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OAP_BACKEND_DOC =
  'https://skywalking.apache.org/docs/main/next/en/setup/backend/backend-dolphinscheduler-monitoring/';

type Widget = {
  id?: string;
  unit?: string;
  visibleWhen?: { kind?: string; expression?: string; op?: string };
};

type LayerTemplate = {
  documentLink?: string;
  dashboards?: { service?: Widget[]; instance?: Widget[] };
};

function loadTemplate(): LayerTemplate {
  return JSON.parse(readFileSync(join(HERE, 'dolphinscheduler.json'), 'utf8')) as LayerTemplate;
}

function widget(scope: 'service' | 'instance', id: string): Widget | undefined {
  const tpl = loadTemplate();
  return tpl.dashboards?.[scope]?.find((w) => w.id === id);
}

/** Matches OAP `backend-dolphinscheduler-monitoring.md` gate table. */
const INSTANCE_GATES: Record<string, string> = {
  master_overload: 'meter_dolphinscheduler_instance_master_overload_count',
  master_consume: 'meter_dolphinscheduler_instance_master_consume_command_count',
  master_failover_count: 'meter_dolphinscheduler_instance_master_scheduler_failover_check_count',
  rpc_exceptions: 'meter_dolphinscheduler_instance_rpc_client_sync_request_exception_count',
  worker_load: 'meter_dolphinscheduler_instance_worker_execute_queue_size',
  worker_utilization: 'meter_dolphinscheduler_instance_worker_cpu_usage',
  worker_free_memory: 'meter_dolphinscheduler_instance_worker_memory_available',
  worker_pressure: 'meter_dolphinscheduler_instance_worker_full_submit_queue_count',
  api_traffic: 'meter_dolphinscheduler_instance_api_request_count',
  alert_pending: 'meter_dolphinscheduler_instance_alert_pending',
  alert_sends: 'meter_dolphinscheduler_instance_alert_send_count',
};

/** Card-header units; undefined means count (no unit field). */
const WIDGET_UNITS: Record<string, string | undefined> = {
  task_outcomes: '/min',
  workflow_outcomes: '/min',
  commands_submit: '/min',
  master_overload: '/min',
  master_consume: '/min',
  master_failover_count: '/min',
  rpc_exceptions: '/min',
  worker_load: undefined,
  worker_utilization: '%',
  worker_free_memory: 'GiB',
  worker_pressure: '/min',
  api_traffic: '/min',
  alert_pending: undefined,
  alert_sends: '/min',
};

describe('DolphinScheduler bundled layer template', () => {
  it('points documentLink at the apache.org OAP backend guide (same as Airflow layer)', () => {
    expect(loadTemplate().documentLink).toBe(OAP_BACKEND_DOC);
  });

  it('service dashboards have no visibleWhen gates', () => {
    for (const w of loadTemplate().dashboards?.service ?? []) {
      expect(w.visibleWhen, w.id).toBeUndefined();
    }
  });

  it.each(Object.entries(INSTANCE_GATES))('instance gate %s', (id, expression) => {
    expect(widget('instance', id)?.visibleWhen).toMatchObject({
      kind: 'mqe',
      op: 'exists',
      expression,
    });
  });

  it.each(
    Object.entries(WIDGET_UNITS).map(([id, unit]) => {
      const scope = ['task_outcomes', 'workflow_outcomes', 'commands_submit'].includes(id)
        ? ('service' as const)
        : ('instance' as const);
      return [scope, id, unit] as const;
    }),
  )('%s widget %s unit', (scope, id, unit) => {
    expect(widget(scope, id)?.unit).toBe(unit);
  });
});