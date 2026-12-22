let adminOrderStatus = "ALL";
let adminOrderKw = "";

document.addEventListener("DOMContentLoaded", async () => {
    const admin = await initAdminShell("orders");

    if (!admin) {
        return;
    }

    renderAdminOrders();
    setupAdminOrderFilters();
    setupAdminOrderModal();
});

function renderAdminOrders() {
    const tbody = document.getElementById("adminOrdersBody");

    if (!tbody) {
        return;
    }

    const list = DataLoader.getOrders().filter(o => {
        const mStatus = adminOrderStatus === "ALL" || o.status === adminOrderStatus;
        const kw = adminOrderKw.toLowerCase().trim();
        const mKw = !kw
            || o.orderId.toLowerCase().includes(kw)
            || (o.receiverEmail || "").toLowerCase().includes(kw)
            || (o.receiverName || "").toLowerCase().includes(kw);
        return mStatus && mKw;
    });

    tbody.innerHTML = "";

    if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:#64748b;">Không có đơn hàng nào phù hợp.</td></tr>`;
        return;
    }

    list.forEach(o => {
        const firstSvc = o.items && o.items[0] ? o.items[0].serviceName : "Dịch vụ AI";
        const extra = o.items && o.items.length > 1 ? ` (+${o.items.length - 1})` : "";
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td class="code-cell">${o.orderId}</td>
            <td>${o.createdAt}</td>
            <td>
                <strong>${o.receiverName || o.username}</strong>
                <div style="font-size:12px;color:#64748b;">${o.receiverEmail || ""}</div>
            </td>
            <td>${firstSvc}${extra}</td>
            <td class="amount-cell">${Number(o.totalAmount).toLocaleString("vi-VN")} đ</td>
            <td><span class="status-badge status-${o.status}">${o.statusLabel || o.status}</span></td>
            <td>
                <div class="table-actions">
                    <button type="button" class="btn btn-secondary btn-xs" onclick="openAdminOrderDetail('${o.orderId}')">Chi tiết</button>
                    ${o.status === "pending" ? `
                        <button type="button" class="btn-pay-xs btn-xs" onclick="approveOrderWithKey('${o.orderId}')">Duyệt & Gán Key</button>
                        <button type="button" class="btn-danger-outline btn-xs" onclick="rejectAdminOrder('${o.orderId}')">Hủy</button>
                    ` : ""}
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function setupAdminOrderFilters() {
    const pills = document.querySelectorAll("#adminOrderFilters .filter-pill");
    pills.forEach(pill => {
        pill.addEventListener("click", () => {
            pills.forEach(p => p.classList.remove("active"));
            pill.classList.add("active");
            adminOrderStatus = pill.getAttribute("data-status");
            renderAdminOrders();
        });
    });

    const search = document.getElementById("adminOrderSearch");

    if (search) {
        search.addEventListener("input", () => {
            adminOrderKw = search.value;
            renderAdminOrders();
        });
    }
}

function approveOrderWithKey(orderId) {
    const orders = DataLoader.getOrders();
    const oIdx = orders.findIndex(o => o.orderId === orderId);

    if (oIdx === -1) {
        return;
    }

    const order = orders[oIdx];
    const keys = DataLoader.getKeys();
    const deliveryLines = [];

    for (const item of (order.items || [])) {
        if (item.productType === "UPGRADE_OWN") {
            deliveryLines.push(`• ${item.serviceName}: Đã nâng cấp chính chủ trên email ${order.receiverEmail} (${item.planDuration})`);
        } else {
            const availIdx = keys.findIndex(k => k.serviceId === item.serviceId && k.status === "available");
            if (availIdx !== -1) {
                keys[availIdx].status = "assigned";
                keys[availIdx].assignedOrderId = orderId;
                deliveryLines.push(`• ${item.serviceName}: ${keys[availIdx].keyValue}`);
            } else if (item.productType === "API_KEY") {
                const rand = Math.random().toString(36).substring(2, 8).toLowerCase();
                const endpoint = item.apiEndpoint || "https://api.cherismai.vn/v1";
                deliveryLines.push(`• ${item.serviceName}: Base URL: ${endpoint} | API Key: sk-cherismai-${rand}9x2a (${item.planDuration})`);
            } else {
                showAdminToast(`<i class="fa-solid fa-triangle-exclamation" style="color:#facc15"></i> Kho không còn tài khoản khả dụng cho "${item.serviceName}".`);
                return;
            }
        }
    }

    localStorage.setItem("ai_keys", JSON.stringify(keys));
    orders[oIdx].status = "completed";
    orders[oIdx].statusLabel = "Đã cấp tài khoản";
    orders[oIdx].deliveredAccount = deliveryLines.join("\n");
    localStorage.setItem("ai_orders", JSON.stringify(orders));

    const payments = DataLoader.getPayments();
    const pIdx = payments.findIndex(p => p.orderId === orderId);

    if (pIdx !== -1) {
        payments[pIdx].status = "success";
        payments[pIdx].statusLabel = "Thành công";
        localStorage.setItem("ai_payments", JSON.stringify(payments));
    }

    renderAdminOrders();
    showAdminToast(`<i class="fa-solid fa-circle-check" style="color:#4ade80"></i> Đã duyệt đơn ${orderId} và xuất Key từ kho.`);
}

function rejectAdminOrder(orderId) {
    const orders = DataLoader.getOrders();
    const oIdx = orders.findIndex(o => o.orderId === orderId);

    if (oIdx === -1) {
        return;
    }

    orders[oIdx].status = "cancelled";
    orders[oIdx].statusLabel = "Đã hủy";
    localStorage.setItem("ai_orders", JSON.stringify(orders));

    const payments = DataLoader.getPayments();
    const pIdx = payments.findIndex(p => p.orderId === orderId);

    if (pIdx !== -1) {
        payments[pIdx].status = "cancelled";
        payments[pIdx].statusLabel = "Đã hủy";
        localStorage.setItem("ai_payments", JSON.stringify(payments));
    }

    renderAdminOrders();
    showAdminToast(`<i class="fa-solid fa-circle-info" style="color:#60a5fa"></i> Đã hủy đơn ${orderId}.`);
}

function openAdminOrderDetail(orderId) {
    const order = DataLoader.getOrders().find(o => o.orderId === orderId);

    if (!order) {
        return;
    }

    document.getElementById("aoTitle").innerText = `Chi tiết đơn ${order.orderId}`;
    document.getElementById("aoId").innerText = order.orderId;
    document.getElementById("aoCustomer").innerText = order.receiverName || order.username;
    document.getElementById("aoEmail").innerText = order.receiverEmail || "-";
    document.getElementById("aoMethod").innerText = order.paymentMethod || "-";
    document.getElementById("aoTotal").innerText = `${Number(order.totalAmount).toLocaleString("vi-VN")} đ`;
    document.getElementById("aoStatus").innerHTML = `<span class="status-badge status-${order.status}">${order.statusLabel || order.status}</span>`;

    const itemsBox = document.getElementById("aoItemsList");
    itemsBox.innerHTML = "";
    (order.items || []).forEach(it => {
        const div = document.createElement("div");
        div.className = "detail-item-line";
        div.innerHTML = `
            <div><strong>${it.serviceName}</strong><div style="font-size:12px;color:#64748b;">${it.productTypeLabel || "Tài khoản"} • SL: ${it.quantity} • ${it.planDuration}</div></div>
            <strong>${(Number(it.price) * Number(it.quantity)).toLocaleString("vi-VN")} đ</strong>
        `;
        itemsBox.appendChild(div);
    });

    const delBox = document.getElementById("aoDeliveredBox");
    const delText = document.getElementById("aoDeliveredText");

    if (order.deliveredAccount) {
        delBox.style.display = "block";
        delText.innerText = order.deliveredAccount;
    } else {
        delBox.style.display = "none";
    }

    const footer = document.getElementById("aoFooter");
    footer.innerHTML = `
        ${order.status === "pending" ? `<button type="button" class="btn btn-primary" onclick="approveOrderWithKey('${order.orderId}'); closeAoModalFn();">Duyệt & Gán Key</button>` : ""}
        <button type="button" class="btn btn-secondary" onclick="closeAoModalFn()">Đóng</button>
    `;

    document.getElementById("adminOrderModal").classList.add("active");
}

function closeAoModalFn() {
    document.getElementById("adminOrderModal").classList.remove("active");
}

function setupAdminOrderModal() {
    const modal = document.getElementById("adminOrderModal");
    const c1 = document.getElementById("closeAoModal");
    const c2 = document.getElementById("closeAoModalBtn");

    if (c1) {
        c1.addEventListener("click", closeAoModalFn);
    }
    if (c2) {
        c2.addEventListener("click", closeAoModalFn);
    }
    if (modal) {
        modal.addEventListener("click", (e) => {
            if (e.target === modal) {
                closeAoModalFn();
            }
        });
    }
}

window.openAdminOrderDetail = openAdminOrderDetail;
window.approveOrderWithKey = approveOrderWithKey;
window.rejectAdminOrder = rejectAdminOrder;
window.closeAoModalFn = closeAoModalFn;
