// Synthetic RM-01 profile. Only these handlers can produce device responses.
const demoStorage = (() => {
    const params = new URLSearchParams(location.search);
    const store = (entries = {}) => {
        const map = new Map(Object.entries(entries));
        return {
            getItem: key => map.get(key) ?? null,
            setItem: (key, value) => map.set(key, String(value)),
            removeItem: key => map.delete(key),
        };
    };
    return {
        local: store({
            ts_language: params.has('lang') ? (params.get('lang').startsWith('zh') ? 'zh-CN' : 'en-US') : document.documentElement.lang,
            ts_token: 'demo-session', ts_username: 'Demo', ts_level: 'root',
            ts_expires: String(Date.now() + 86_400_000),
        }),
        session: store(),
    };
})();

const demoDevice = (() => {
    let version = '0.7.1';
    const updatedVersion = '0.7.2-demo';
    const started = Date.now();
    const eth = {
        connected: true, link_up: true, status: 'connected', dhcp: true,
        ip: '192.0.2.10', netmask: '255.255.255.0', gateway: '192.0.2.1',
        dns: '192.0.2.1', mac: '02:00:00:00:00:01',
    };
    const wifi = {connected: false, enabled: false, ssid: ''};
    const ap = {enabled: true, ssid: 'RM-01 Demo', ip: '192.0.2.20', channel: 6, clients: 0};
    const memory = {
        internal: {total: 327680, free: 129536}, psram: {total: 8388608, free: 6209536},
    };
    const cpu = {cores: [{id: 0, usage: 18}, {id: 1, usage: 22}], total_usage: 20};
    const power = {power_chip: {valid: true, crc_valid: true, voltage_v: 28.0, current_a: 5.0, power_w: 140.0}, voltage: {supply_v: 27.76}};
    const info = () => ({
        chip: {model: 'ESP32-S3', cores: 2}, app: {version, idf_version: '5.5.2'},
        uptime_ms: 39_402_000 + Date.now() - started,
    });
    const fan = {id: 0, enabled: true, mode: 'auto', duty: 15, requested_duty: 15,
        duty_valid: true, tti_capable: true, tti_enabled: true, tti_state: 'active'};
    const curve = {curve: [{temp: 30, duty: 20}, {temp: 45, duty: 40}, {temp: 60, duty: 70}, {temp: 80, duty: 100}],
        hysteresis: 3, min_interval: 2000, min_duty: 20, max_duty: 100};
    let bindings = [{name: 'demo.gpu_temp', weight: 1}];
    let testTemperature = null;
    const temperature = () => testTemperature ?? +(47.3 + 0.35 * Math.sin((Date.now() - started) / 11000)).toFixed(1);
    const fanStatus = () => ({
        temperature: temperature(), temp_manual: testTemperature !== null, temp_valid: true,
        fans: [{...fan, temperature: temperature(), rpm: Math.round(fan.duty * 43),
            horizon_age_s: 0, tti_horizon: [
                [0, temperature(), fan.duty], [30, 47.1, 15], [90, 46.7, 15], [180, 46.2, 15],
            ]}],
    });
    const devices = ['board', 'touch', 'matrix'].map((name, index) => ({
        name, count: [28, 1, 1024][index], width: name === 'matrix' ? 32 : undefined,
        height: name === 'matrix' ? 32 : undefined, layout: name === 'matrix' ? 'matrix' : 'strip',
        brightness: [96, 72, 128][index], current: {on: true, color: {r: 76, g: 136, b: 215}},
    }));
    const services = {services: ['WebUI', 'LED', 'Automation'].map(name => ({name, state: 'RUNNING', healthy: true}))};
    const widgets = [
        {id: 'gpu', type: 'ring', label: 'GPU VRAM', expression: '${demo.vram}', min: 0, max: 100, unit: '%', decimals: 0, color: '#5985eb'},
        {id: 'temp', type: 'temp', label: 'GPU', expression: '${demo.gpu_temp}', min: 0, max: 100, unit: '°C', decimals: 1, color: '#f59e0b'},
        {id: 'host', type: 'gauge', label: 'CPU', expression: '${demo.cpu}', min: 0, max: 100, unit: '%', decimals: 0, color: '#20aa85'},
    ];
    const host = {id: 'rm01', name: 'RM-01 Inference', host: '192.0.2.30', port: 22, username: 'demo', key_id: 'demo-key', auth_type: 'key'};
    const commands = [
        {id: 'uptime', host_id: host.id, name: 'System uptime', command: 'uptime', timeout: 10},
        {id: 'gpu-status', host_id: host.id, name: 'GPU status', command: 'nvidia-smi', timeout: 10},
    ];
    const rules = [
        {id: 'night-led', name: 'Night lighting', enabled: true, manual_trigger: true, allow_manual_trigger: true, conditions_count: 1, actions_count: 1, trigger_count: 4},
        {id: 'thermal', name: 'Thermal check', enabled: true, manual_trigger: true, allow_manual_trigger: true, show_on_dashboard: true, conditions_count: 1, actions_count: 1, trigger_count: 12},
    ];
    const runs = ['Qwen3.8-27B-NVFP4', 'Qwen3.8-Flash-Next-NVFP4'].map((name, i) => ({
        run_id: 'demo-model-' + i, command_id: 'model-' + i, rule_id: 'model-' + i,
        name, host: host.host, username: host.username, port: 22, keyid: 'demo-key',
        current: true, state: i === 0 ? 'ready' : 'stopped', confirmed_ms: 1000, log_file: '/demo/model-' + i + '.log',
    }));
    for (const run of runs) {
        rules.push({id: run.rule_id, name: run.name, enabled: true, allow_manual_trigger: true,
            manual_trigger: true, show_on_dashboard: true, ssh_commands: [run.command_id],
            conditions_count: 0, actions_count: 1, trigger_count: 0});
    }
    let operationId = 0;
    const templates = [{id: 'thermal-log', name: 'Record temperature', type: 'log', description: 'RM-01 GPU telemetry', log: {level: 3, message: 'Thermal sample recorded'}}];
    const sources = [{id: 'gpu', label: 'RM-01 telemetry', type: 'http', enabled: true, poll_interval_ms: 5000, url: 'http://192.0.2.30/metrics'}];
    let engine = 'running';
    const variables = () => Object.entries({'demo.gpu_temp': temperature(), 'demo.vram': 62, 'demo.cpu': 24})
        .map(([name, value]) => ({name, value, type: 'number', age_ms: 420}));
    const dir = (...names) => names.map(entry => typeof entry === 'string'
        ? {name: entry, type: 'file', size: 1024} : {name: entry[0], type: 'dir', size: 0});
    const folders = {
        '/': dir(['sdcard'], ['spiffs']),
        '/sdcard': dir(['config'], ['logs'], 'system.json', 'README.txt'),
        '/sdcard/config': dir('cooling.json'),
        '/sdcard/logs': dir('system.log'),
        '/spiffs': dir('index.html'),
    };
    const files = {
        '/sdcard/README.txt': 'RM-01 interface demo. All settings and readings are local samples.\n',
        '/sdcard/system.json': '{"device":"RM-01","firmware":"0.7.1","ip":"192.0.2.10"}\n',
        '/sdcard/config/cooling.json': JSON.stringify(curve, null, 2) + '\n',
        '/sdcard/logs/system.log': '[demo] Thermal Intelligence active\n',
        '/spiffs/index.html': '<!doctype html><title>TianshanOS demo device</title>',
    };
    const logLines = [
        'TianshanOS 0.7.1 initialized',
        'Ethernet link up · 192.0.2.10',
        'RM-01 telemetry source connected',
        'Fan 0 · Thermal Intelligence active',
    ];
    const logs = logLines.map((message, i) => ({timestamp: started - 1000 * (logLines.length - i), level: 3,
        task: 'demo', tag: ['system', 'network', 'telemetry', 'fan'][i], message}));
    const net = {eth, ethernet: eth, wifi, wifi_sta: wifi, ap, wifi_ap: ap};
    const tempStatus = () => ({temperature_c: temperature(), temperature: temperature(), valid: true, source: 'variable',
        bound_variables: bindings.map(item => ({...item, value: temperature(), valid: true}))});
    const active = {active_version: 'demo-1', persisted_version: 'demo-1', version: 'demo-1', loaded: true};
    const storage = {sd: {mounted: true, total: 17179869184, used: 31457280}, spiffs: {mounted: true, total: 2097152, used: 1413120}};
    const reads = {
        'auth/status': {valid: true, username: 'Demo', level: 'root', password_changed: true},
        'system/memory': memory, 'system/memory_detail': {dram: memory.internal, psram: memory.psram, tasks: []},
        'system/cpu': cpu, 'system/tasks': {tasks: []},
        'network/status': net, 'network/eth/status': eth, 'network/wifi/mode': {mode: 'ap'},
        'network/wifi/ap/config': ap, 'network/wifi/ap/stations': {stations: []},
        'network/lpmu_access/status': {state: 'idle'}, 'dhcp/status': {running: true, enabled: true, clients: 0},
        'dhcp/clients': {clients: []}, 'nat/status': {enabled: false},
        'power/status': power, 'power/protection/status': {initialized: true, running: true, state: 'normal'},
        'power/protection/config': {low_voltage: 12.6, recovery_voltage: 18, shutdown_delay: 60, recovery_hold: 5, fan_stop_delay: 30},
        'device/usb/status': {configured: true, target: 'agx'},
        'device/status': {power: true, state: 'on', status: 'on', devices: []},
        'device/ping': {success: true, reachable: true},
        'fan/config': curve, 'service/list': services, 'led/list': {devices},
        'led/effect/list': {effects: []}, 'led/filter/list': {filters: []}, 'led/font/list': {fonts: []},
        'led/color_correction/get': {enabled: true, white_point: {red_scale: 1, green_scale: 1, blue_scale: 1}, gamma: {gamma: 2.2}},
        'ui/widgets/get': {widgets, refresh_interval: 4000, source: 'sdcard'},
        'storage/status': storage, 'automation/rules/list': {...active, rules},
        'automation/sources/list': {...active, sources},
        'automation/actions/list': {...active, templates},
        'automation/config/status': {...active, source: 'sd', sd_available: true},
        'automation/user_variables/list': {variables: []},
        'ssh/hosts/list': {hosts: [host]}, 'ssh/commands/list': {commands},
        'ssh/known_hosts/list': {hosts: [{host: host.host, port: 22, type: 'ssh-ed25519', fingerprint: 'SHA256:demo-only'}]},
        'key/list': {keys: []}, 'ssh/key/list': {keys: []}, 'hosts/list': {hosts: []},
        'automation/services/list': {items: runs},
        'cert/status': {has_private_key: false, has_certificate: false, validity: 'missing', https: {running: false, port: 443}},
        'config/pack/info': {can_export: false}, 'config/pack/list': {files: []},

        'ota/status': {state: 'idle'}, 'ota/server/get': {url: 'https://firmware.demo.invalid/'},
        'ota/partitions': {running: {label: 'ota_0', address: 65536, size: 3145728, version, project: 'TianshanOS'},
            next: {label: 'ota_1', address: 3211264, size: 3145728, version: '0.7.0', project: 'TianshanOS', is_bootable: true}, can_rollback: true},
    };
    let otaStarted = 0;
    let otaWritten = false;
    let execID = 0;
    const commandResults = {
        uptime: '01:42:09 up 10:56, load average: 0.38, 0.27, 0.21',
        'nvidia-smi': 'GPU 0   NVIDIA Jetson   54 C   62% memory used',
    };
    const ok = data => ({code: 0, data});
    const fail = (code = 8, error = 'demo_only') => ({code, error});
    const automationStatus = () => ({state: engine, rules_count: rules.length, sources_count: sources.length,
        variables_count: variables().length, uptime_ms: Date.now() - started});
    const writable = {
        'fan/set': ({duty}) => (fan.duty = fan.requested_duty = duty, {duty}),
        'fan/mode': ({mode, tti_enabled}) => {
            fan.mode = mode;
            if (typeof tti_enabled === 'boolean') fan.tti_enabled = tti_enabled;
            return fan;
        },
        'fan/curve': params => (Object.assign(curve, params), curve),
        'fan/limits': params => (Object.assign(curve, params), curve),
        'led/brightness': ({device, brightness}) => Object.assign(devices.find(d => d.name === device), {brightness}),
        'led/clear': ({device}) => Object.assign(devices.find(d => d.name === device).current, {on: false}),
        'led/save': () => ({}),
        'ui/widgets/set': ({widgets: updated, refresh_interval}) => {
            widgets.splice(0, widgets.length, ...updated);
            reads['ui/widgets/get'].refresh_interval = refresh_interval;
            return {};
        },
        'automation/start': () => (engine = 'running', automationStatus()),
        'automation/stop': () => (engine = 'stopped', automationStatus()),
        'automation/pause': () => (engine = 'paused', automationStatus()),
        'automation/resume': () => (engine = 'running', automationStatus()),
        'ota/upgrade_url': () => (otaWritten = false, otaStarted = Date.now(), {}),
        'ota/upgrade_file': () => (otaWritten = false, otaStarted = Date.now(), {}),
        'ota/www/start': () => (otaStarted = Date.now(), {}),
        'ota/www/start_sdcard': () => (otaStarted = Date.now(), {}),
        'ota/abort': () => (otaStarted = 0, otaWritten = false, {}),
    };
    function respond(endpoint, params) {
        if (Object.hasOwn(reads, endpoint)) return ok(reads[endpoint]);
        if (Object.hasOwn(writable, endpoint)) return ok(writable[endpoint](params));
        switch (endpoint) {
        case 'config/get': return ok({value: demoStorage.local.getItem('ts_language') === 'zh-CN' ? 1 : 0});
        case 'config/set':
            return params.key === 'system.language' ? ok({}) : fail();
        case 'system/info': return ok(info());
        case 'time/info': return ok({year: 2026, synced: true, source: 'ntp', timezone: 'CST-8'});
        case 'fan/status': return ok(fanStatus());
        case 'led/fill': {
            const device = devices.find(item => item.name === params.device);
            if (!device) return fail(2, 'led_device_not_found');
            if (!/^#[0-9a-f]{6}$/i.test(params.color)) return fail(1, 'invalid_request');
            const [r, g, b] = [1, 3, 5].map(offset => Number.parseInt(params.color.slice(offset, offset + 2), 16));
            Object.assign(device.current, {on: true, color: {r, g, b}});
            return ok(device.current);
        }
        case 'temp/status': return ok(tempStatus());
        case 'temp/bind':
            if (params.variables) bindings = params.variables;
            return ok(tempStatus());
        case 'temp/manual':
            testTemperature = params.temperature ?? params.temperature_c ?? params.value;
            return ok(tempStatus());
        case 'temp/select':
            testTemperature = null;
            return ok(tempStatus());
        case 'storage/list':
            return Object.hasOwn(folders, params.path) ? ok({path: params.path, entries: folders[params.path]}) : fail(2, 'file_not_found');
        case 'automation/status': return ok(automationStatus());
        case 'automation/variables/list': return ok({variables: variables()});
        case 'automation/rules/get': {
            const rule = rules.find(item => item.id === params.id);
            return rule ? ok({rule: {...rule, cooldown_ms: 1000,
                conditions: [{variable: 'demo.gpu_temp', operator: '>', value: 50}],
                actions: [{template_id: 'thermal-log'}]}}) : fail(2, 'rule_not_found');
        }
        case 'automation/rules/enable':
        case 'automation/rules/disable': {
            const rule = rules.find(item => item.id === params.id);
            if (!rule) return fail(2, 'rule_not_found');
            rule.enabled = endpoint.endsWith('/enable') && params.enabled !== false;
            return ok({...active, source: 'sd', saved: true});
        }
        case 'automation/rules/trigger': {
            const rule = rules.find(item => item.id === params.id);
            if (!rule) return fail(2, 'rule_not_found');
            if (engine !== 'running') return fail(4, 'engine_not_accepting');
            if (!rule.enabled) return fail(4, 'rule_disabled');
            rule.trigger_count++;
            const run = runs.find(item => item.rule_id === rule.id);
            if (run) run.state = 'ready';
            return ok({status: 'completed', success: true, output: 'Thermal sample recorded'});
        }
        case 'automation/services/status':
        case 'automation/services/stop': {
            const run = runs.find(item => item.run_id === params.run_id);
            if (!run) return fail(2);
            if (endpoint.endsWith('/stop')) run.state = 'stopped';
            if (endpoint.endsWith('/stop') || params.verify) {
                run.operation_id = ++operationId;
                run.operation_phase = 'succeeded';
            }
            return ok(run);
        }
        case 'ssh/exec_stream': {
            if (!Object.hasOwn(commandResults, params.command)) return fail();
            const id = ++execID;
            setTimeout(() => {
                handleEvent({type: 'ssh_exec_output', session_id: id, data: commandResults[params.command] + '\n'});
                handleEvent({type: 'ssh_exec_done', session_id: id, status: 'success', exit_code: 0});
            }, 100);
            return ok({session_id: id});
        }
        case 'system/reboot':
            if (!otaWritten) return fail();
            [reads['ota/partitions'].running, reads['ota/partitions'].next] =
                [reads['ota/partitions'].next, reads['ota/partitions'].running];
            version = reads['ota/partitions'].running.version;
            otaStarted = 0;
            otaWritten = false;
            return ok({});
        case 'ota/version': return ok({project: 'TianshanOS', version, idf_version: '5.5.2'});
        case 'ota/test_connection':
            return params.url === reads['ota/server/get'].url ? ok({
                dns_ok: true, tcp_ok: true, http_ok: true, resolved_ip: '192.0.2.40',
            }) : fail();
        case 'ssh/exec':
            return ok({exit_code: 0, stdout: '[demo] Model profile loaded\n[demo] Inference endpoint ready\n'});
        case 'automation/actions/get': return ok({template: templates[0]});
        case 'automation/actions/execute': return ok({output: 'Thermal sample recorded'});
        case 'ota/www/progress':
        case 'ota/progress': {
            const progress = otaStarted ? Math.min(100, Math.floor((Date.now() - otaStarted) / 85)) : 0;
            if (progress === 100) {
                otaWritten = true;
                reads['ota/partitions'].next.version = updatedVersion;
            }
            return ok({percent: progress, received: progress * 30000, total: 3000000,
                state: !otaStarted ? 'idle' : progress === 100 ? 'pending_reboot' : 'downloading'});
        }
        default: return fail();
        }
    }
    return {respond, files, logs, dashboard: () => ({fan: fanStatus(), cpu, power, memory, info: info()})};
})();

// A drop-in transport for the native API client. URLs never leave this frame.
async function demoFetch(input, options = {}) {
    const url = new URL(input, location.href);
    const apiPrefix = '/api/v1/';
    if (url.href === 'https://firmware.demo.invalid/version') {
        return Response.json({version: '0.7.2-demo', size: 3000000, compile_date: 'Demo'});
    }
    if (url.origin !== location.origin || !url.pathname.startsWith(apiPrefix)) {
        throw new TypeError('No device connection in the demo');
    }
    if (url.pathname === '/api/v1/file/download') {
        const path = url.searchParams.get('path');
        return Object.hasOwn(demoDevice.files, path)
            ? new Response(demoDevice.files[path], {headers: {'Content-Type': 'text/plain; charset=utf-8'}})
            : Response.json({code: 2, error: 'file_not_found'}, {status: 404});
    }
    if (options.body && typeof options.body !== 'string') return Response.json({code: 8, error: 'demo_only'}, {status: 405});
    const params = (options.body ? JSON.parse(options.body) : Object.fromEntries(url.searchParams)) ?? {};
    const result = demoDevice.respond(url.pathname.slice(apiPrefix.length), params);
    return Response.json(result);
}

class DemoSocket {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSING = 2;
    static CLOSED = 3;
    readyState = DemoSocket.CONNECTING;
    topics = new Map();

    constructor() {
        setTimeout(() => {
            if (this.readyState !== DemoSocket.CONNECTING) return;
            this.readyState = DemoSocket.OPEN;
            this.onopen?.();
        }, 0);
    }

    emit(message) {
        queueMicrotask(() => {
            if (this.readyState === DemoSocket.OPEN) this.onmessage?.({data: JSON.stringify(message)});
        });
    }

    send(raw) {
        const message = JSON.parse(raw);
        switch (message.type) {
        case 'auth': this.emit({type: 'auth_ok'}); break;
        case 'ping': this.emit({type: 'pong'}); break;
        case 'subscribe':
            this.emit({type: 'subscribed', topic: message.topic});
            if (message.topic === 'system.dashboard' && !this.topics.has(message.topic)) {
                const send = () => this.emit({type: 'data', topic: message.topic, data: demoDevice.dashboard()});
                send();
                this.topics.set(message.topic, setInterval(send, 3000));
            }
            break;
        case 'unsubscribe':
            clearInterval(this.topics.get(message.topic));
            this.topics.delete(message.topic);
            break;
        case 'terminal_start': this.emit({type: 'connected', prompt: 'rm01-demo> '}); break;
        case 'log_get_history': this.emit({type: 'log_history', logs: demoDevice.logs}); break;
        case 'terminal_input': {
            const command = String(message.data ?? message.input ?? '').trim();
            const samples = {help: 'help  version  uptime', version: 'TianshanOS 0.7.1', uptime: '10h 56m'};
            this.emit({type: 'output', data: (Object.hasOwn(samples, command) ? samples[command] : samples.help) + '\r\n'});
            this.emit({type: 'done'});
            break;
        }
        }
    }

    close() {
        for (const timer of this.topics.values()) clearInterval(timer);
        this.topics.clear();
        this.readyState = DemoSocket.CLOSED;
    }
}
