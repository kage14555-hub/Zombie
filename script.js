// script.js — Process simulation logic + UI updates

let processes = {};
let nextPid = 2001;
let totalSpawns = 0;
let totalReaps = 0;
let chart = null;

// ── Process Logic ─────────────────────────────────────────────────────────

function createParent() {
    const pid = nextPid++;
    processes[pid] = { pid, ppid: 1, name: "Parent_Proc_" + pid, status: "Running" };
    totalSpawns++;
    syncUIDisplays();
}

function forkFromDashboard() {
    const input = document.getElementById("dashboardParentPid");
    const ppid = parseInt(input.value);
    const parent = processes[ppid];
    if (!ppid || !parent || parent.status !== "Running") {
        alert("Execution Refused: Valid parent PID in 'Running' state required.");
        return;
    }
    const pid = nextPid++;
    processes[pid] = { pid, ppid, name: "Child_Proc_" + pid, status: "Running" };
    totalSpawns++;
    input.value = "";
    syncUIDisplays();
}

function triggerKill(pid) {
    const p = processes[pid];
    if (!p) return;
    const parent = processes[p.ppid];
    if (p.ppid !== 1 && parent && parent.status === "Running") {
        p.status = "Zombie";
    } else {
        delete processes[pid];
        Object.values(processes).forEach(c => {
            if (c.ppid === pid && c.status === "Running") {
                c.ppid = 1;
                c.status = "Orphan";
            }
        });
    }
    syncUIDisplays();
}

function reapZombies() {
    totalReaps++;
    Object.keys(processes).forEach(id => {
        if (processes[id].status === "Zombie") delete processes[id];
    });
    syncUIDisplays();
}

function resetSimulation() {
    processes = {};
    nextPid = 2001;
    syncUIDisplays();
}

// ── UI ────────────────────────────────────────────────────────────────────

function initializeSimulation() {
    document.getElementById("interface-login").classList.add("hidden");
    document.getElementById("mainLayout").classList.remove("hidden");
    startChart();
    startTicker();
    switchInterface("dashboard-visualizer");
}

function logout() {
    document.getElementById("mainLayout").classList.add("hidden");
    document.getElementById("interface-logout").classList.remove("hidden");
}

function returnToLogin() { location.reload(); }

function switchInterface(targetId) {
    ["dashboard-visualizer", "monitor", "analytics"].forEach(tab => {
        document.getElementById("interface-" + tab).classList.add("hidden");
        document.getElementById("btn-" + tab).classList.remove("nav-active");
    });
    document.getElementById("interface-" + targetId).classList.remove("hidden");
    document.getElementById("btn-" + targetId).classList.add("nav-active");
    syncUIDisplays();
}

// ── Render ────────────────────────────────────────────────────────────────

function syncUIDisplays() {
    const list = Object.values(processes);
    let zombies = 0, orphans = 0;

    const dashTable     = document.getElementById("dashboardTableBody");
    const treeContainer = document.getElementById("treeGraphicMap");
    const zombieLog     = document.getElementById("zombieLogList");
    const orphanLog     = document.getElementById("orphanLogList");

    if (zombieLog) zombieLog.innerHTML = "";
    if (orphanLog) orphanLog.innerHTML = "";

    if (treeContainer) treeContainer.innerHTML = `
        <div class="card" style="padding:10px;text-align:center;min-width:100px">
            <div style="font-size:11px;color:#166534;font-weight:bold">init</div>
            <div class="heading" style="color:#15803d">PID 1</div>
        </div>`;

    if (dashTable) dashTable.innerHTML = list.length ? "" :
        `<tr><td colspan="5" class="text-center py-8 text-gray-500 font-bold uppercase text-xs tracking-wider">No entries active. Create a parent process to begin.</td></tr>`;

    list.forEach(p => {
        const isZombie = p.status === "Zombie";
        const isOrphan = p.status === "Orphan";
        if (isZombie) zombies++;
        if (isOrphan) orphans++;

        const badgeColor = isZombie ? "#78716c" : isOrphan ? "#0ea5e9" : "#22c55e";
        const rowBg      = isZombie ? "#f5f5f4" : isOrphan ? "#f0f9ff" : "#fff";
        const nodeStyle  = isZombie
            ? "border-color:#7a2b2b;animation:blink 1.5s infinite ease-in-out;"
            : isOrphan ? "border-color:#0ea5e9;background:#f0f9ff;" : "";

        if (dashTable) dashTable.innerHTML += `
            <tr style="border-bottom:1px solid #e5d5b8;background:${rowBg}">
                <td style="padding:10px 16px;color:#92400e">PID: ${p.pid}</td>
                <td style="padding:10px 16px;color:#6b7280">${p.ppid === 1 ? "1 (init)" : p.ppid}</td>
                <td style="padding:10px 16px">${p.name}</td>
                <td style="padding:10px 16px">
                    <span style="background:${badgeColor};color:#fff;padding:2px 8px;border-radius:6px;font-size:11px;font-weight:bold">
                        ${p.status}
                    </span>
                </td>
                <td style="padding:10px 16px;text-align:right">
                    <button onclick="triggerKill(${p.pid})"
                        style="background:#ef4444;color:#fff;border:none;padding:4px 12px;border-radius:6px;font-weight:bold;cursor:pointer;font-size:11px">
                        SIGKILL
                    </button>
                </td>
            </tr>`;

        if (treeContainer) treeContainer.innerHTML += `
            <div class="card" style="padding:10px;text-align:center;min-width:110px;${nodeStyle}">
                <div style="font-size:10px;font-weight:bold">${p.name}</div>
                <div class="heading">PID ${p.pid}</div>
                <div style="font-size:10px;opacity:0.6">PPID: ${p.ppid}</div>
            </div>`;

        if (isZombie && zombieLog) zombieLog.innerHTML +=
            `<li>🪦 [DEFUNCT]: PID ${p.pid} entered Zombie state.</li>`;
        if (isOrphan && orphanLog) orphanLog.innerHTML +=
            `<li>🎈 [ORPHANED]: PID ${p.pid} re-parented to init (1).</li>`;
    });

    const el = id => document.getElementById(id);
    if (el("dashTotalCount"))     el("dashTotalCount").innerText     = list.length;
    if (el("monitorZombieCount")) el("monitorZombieCount").innerText  = zombies;
    if (el("monitorOrphanCount")) el("monitorOrphanCount").innerText  = orphans;
    if (el("reportTotalSpawns"))  el("reportTotalSpawns").innerText   = totalSpawns;
    if (el("reportWaitCalls"))    el("reportWaitCalls").innerText     = totalReaps;
    if (el("dashCpuText"))        ; // updated by ticker
}

// ── Chart ─────────────────────────────────────────────────────────────────

function startChart() {
    const canvas = document.getElementById("analyticsGraph");
    if (!canvas) return;
    chart = new Chart(canvas.getContext("2d"), {
        type: "line",
        data: {
            labels: Array(10).fill(""),
            datasets: [
                { label: "CPU %", data: Array(10).fill(10), borderColor: "#0284c7", borderWidth: 3, tension: 0.4, pointRadius: 0, fill: true, backgroundColor: "rgba(2,132,199,0.1)" },
                { label: "RAM %", data: Array(10).fill(45), borderColor: "#ea580c", borderWidth: 2, tension: 0.3, pointRadius: 0 }
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            scales: { x: { display: false }, y: { min: 0, max: 100, grid: { color: "rgba(0,0,0,0.05)" } } }
        }
    });
}

function startTicker() {
    setInterval(() => {
        const cpu = Math.floor(Math.random() * 20) + 5;
        const ram = Math.floor(Math.random() * 10) + 45;
        const cpuEl = document.getElementById("dashCpuText");
        const ramEl = document.getElementById("reportRamText");
        if (cpuEl) cpuEl.innerText = cpu + "%";
        if (ramEl) ramEl.innerText = ram + "%";
        if (chart) {
            chart.data.datasets[0].data.push(cpu); chart.data.datasets[0].data.shift();
            chart.data.datasets[1].data.push(ram); chart.data.datasets[1].data.shift();
            chart.update();
        }
    }, 1000);
}

// ── Boot ──────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("loginBtn").addEventListener("click",       initializeSimulation);
    document.getElementById("returnBtn").addEventListener("click",      returnToLogin);
    document.getElementById("logoutBtn").addEventListener("click",      logout);
    document.getElementById("createParentBtn").addEventListener("click", createParent);
    document.getElementById("forkBtn").addEventListener("click",        forkFromDashboard);
    document.getElementById("reapBtn").addEventListener("click",        reapZombies);
    document.getElementById("resetBtn").addEventListener("click",       resetSimulation);
    document.getElementById("btn-dashboard-visualizer").addEventListener("click", () => switchInterface("dashboard-visualizer"));
    document.getElementById("btn-monitor").addEventListener("click",    () => switchInterface("monitor"));
    document.getElementById("btn-analytics").addEventListener("click",  () => switchInterface("analytics"));
});