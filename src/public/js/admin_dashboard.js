document.addEventListener("DOMContentLoaded", async () => {
    const admin = await initAdminShell("dashboard");

    if (!admin) {
        return;
    }

    renderDashboard("ALL");

    const periodFilter = document.getElementById("reportPeriodFilter");

    if (periodFilter) {
        periodFilter.addEventListener("change", () => {
            renderDashboard(periodFilter.value);
        });
    }

    const resetBtn = document.getElementById("resetDemoDataBtn");

    if (resetBtn) {
        resetBtn.addEventListener("click", async () => {
            await DataLoader.resetAllData();
            renderDashboard(periodFilter ? periodFilter.value : "ALL");
            showAdminToast(`<i class="fa-solid fa-circle-check" style="color:#4ade80"></i> Đã khôi phục dữ liệu mẫu mặc định.`);
        });
    }
});

function matchPeriod(dateStr, period) {
    if (period === "ALL" || !dateStr) {
        return true;
    }

    const now = new Date();
    const pad = n => String(n).padStart(2, "0");
    const todayPrefix = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;
    const monthSuffix = `/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;

    if (period === "TODAY") {
        return dateStr.startsWith(todayPrefix);
    }

    if (period === "MONTH") {
        return dateStr.includes(monthSuffix);
    }

    return true;
}

function renderDashboard(period) {
    const orders = DataLoader.getOrders().filter(o => matchPeriod(o.createdAt, period));
    const imports = DataLoader.getImports().filter(i => matchPeriod(i.importDate, period));
    const warranties = DataLoader.getWarranties();

    const completedOrders = orders.filter(o => o.status === "completed");
    const revenue = completedOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
    const cost = imports.reduce((sum, i) => sum + Number(i.totalCost || 0), 0);
    const profit = revenue - cost;

    const pendingOrders = orders.filter(o => o.status === "pending").length;
    const pendingWarranties = warranties.filter(w => w.ticketStatus === "pending").length;

    document.getElementById("kpiRevenue").innerText = `${revenue.toLocaleString("vi-VN")} đ`;
    document.getElementById("kpiCost").innerText = `${cost.toLocaleString("vi-VN")} đ`;
    document.getElementById("kpiProfit").innerText = `${profit.toLocaleString("vi-VN")} đ`;
    document.getElementById("kpiPending").innerText = pendingOrders + pendingWarranties;

    const recentBody = document.getElementById("recentOrdersBody");
    recentBody.innerHTML = "";

    if (orders.length === 0) {
        recentBody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:#64748b;">Chưa có dữ liệu giao dịch.</td></tr>`;
    } else {
        orders.slice(0, 6).forEach(o => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td class="code-cell">${o.orderId}</td>
                <td>${o.receiverName || o.username}</td>
                <td class="amount-cell">${Number(o.totalAmount).toLocaleString("vi-VN")} đ</td>
                <td><span class="status-badge status-${o.status}">${o.statusLabel || o.status}</span></td>
            `;
            recentBody.appendChild(tr);
        });
    }

    const salesMap = {};
    completedOrders.forEach(o => {
        (o.items || []).forEach(it => {
            if (!salesMap[it.serviceName]) {
                salesMap[it.serviceName] = 0;
            }
            salesMap[it.serviceName] += Number(it.quantity || 1);
        });
    });

    const topList = document.getElementById("topServicesList");
    topList.innerHTML = "";
    const sorted = Object.entries(salesMap).sort((a, b) => b[1] - a[1]);

    if (sorted.length === 0) {
        topList.innerHTML = `<div style="color:#64748b;font-size:13px;">Chưa có dữ liệu bán hàng trong khoảng thời gian này.</div>`;
        return;
    }

    sorted.slice(0, 5).forEach(([name, count], idx) => {
        const div = document.createElement("div");
        div.className = "top-rank-item";
        div.innerHTML = `
            <span><strong>#${idx + 1}</strong> ${name}</span>
            <span class="status-badge status-completed">${count} lượt mua</span>
        `;
        topList.appendChild(div);
    });
}
